// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MockToken.sol";
import "../src/MockStrategy.sol";
import "../src/Vault.sol";
import "../src/VaultRegistry.sol";
import "../src/VaultFactory.sol";

contract DiracVaultTest is Test {
    MockToken token;
    VaultRegistry registry;
    VaultFactory factory;
    address curator = address(0xBEEF);
    address depositor = address(0xCAFE);

    function setUp() public {
        token = new MockToken("Mock USDC", "mUSDC", 6);
        registry = new VaultRegistry();
        factory = new VaultFactory(address(registry), address(token));
        registry.setFactory(address(factory));
    }

    function _defaultInfra() internal pure returns (Vault.InfraParams memory) {
        return Vault.InfraParams("Arbitrum", "wETH", "USDC", "ETH", "Chainlink");
    }

    function _defaultRisk() internal pure returns (Vault.RiskParams memory) {
        return Vault.RiskParams(6000, 7000, 500, 1000, 5000);
    }

    function _defaultExec() internal pure returns (Vault.ExecParams memory) {
        return Vault.ExecParams(200, 2000, 500, 5000, 1000);
    }

    function _deployVault() internal returns (Vault) {
        vm.prank(curator);
        address addr = factory.deployVault(1, _defaultInfra(), _defaultRisk(), _defaultExec());
        return Vault(addr);
    }

    function _deployAndFund() internal returns (Vault vault) {
        vault = _deployVault();
        token.mint(depositor, 1000e6);
        vm.startPrank(depositor);
        token.approve(address(vault), 1000e6);
        vault.deposit(1000e6, depositor);
        vm.stopPrank();
    }

    // --- Deployment tests ---

    function testDeployVault() public {
        Vault vault = _deployVault();
        assertTrue(address(vault) != address(0));
        assertEq(vault.curator(), curator);
        assertEq(vault.strategyId(), 1);
        assertEq(vault.targetLTV(), 6000);
        assertTrue(address(vault.strategy()) != address(0));
        assertFalse(vault.tradeCycleActive());
    }

    function testRegistryRecordsVault() public {
        vm.prank(curator);
        address vault = factory.deployVault(2, _defaultInfra(), _defaultRisk(), _defaultExec());
        address[] memory byCurator = registry.getVaultsByCurator(curator);
        assertEq(byCurator.length, 1);
        assertEq(byCurator[0], vault);
    }

    function testRevertInvalidStrategy() public {
        vm.prank(curator);
        vm.expectRevert("VaultFactory: invalid strategyId");
        factory.deployVault(0, _defaultInfra(), _defaultRisk(), _defaultExec());
    }

    function testRevertBadLTV() public {
        Vault.RiskParams memory bad = Vault.RiskParams(7000, 6000, 500, 1000, 5000);
        vm.prank(curator);
        vm.expectRevert("VaultFactory: maxLTV must exceed targetLTV");
        factory.deployVault(1, _defaultInfra(), bad, _defaultExec());
    }

    // --- ERC4626 deposit/withdraw tests ---

    function testDepositAndWithdraw() public {
        Vault vault = _deployAndFund();

        assertEq(vault.balanceOf(depositor), 1000e6);
        assertEq(vault.totalAssets(), 1000e6);

        vm.prank(depositor);
        vault.withdraw(500e6, depositor, depositor);
        assertEq(token.balanceOf(depositor), 500e6);
        assertEq(vault.totalAssets(), 500e6);
    }

    // --- Trade Cycle tests ---

    function testStartAndEndTradeCycle() public {
        Vault vault = _deployAndFund();

        vm.prank(curator);
        vault.startTradeCycle();
        assertTrue(vault.tradeCycleActive());

        vm.prank(curator);
        vault.endTradeCycle();
        assertFalse(vault.tradeCycleActive());
    }

    function testDepositBlockedDuringTradeCycle() public {
        Vault vault = _deployAndFund();

        vm.prank(curator);
        vault.startTradeCycle();

        // maxDeposit should return 0
        assertEq(vault.maxDeposit(depositor), 0);

        // Attempt deposit should revert
        token.mint(depositor, 100e6);
        vm.startPrank(depositor);
        token.approve(address(vault), 100e6);
        vm.expectRevert();
        vault.deposit(100e6, depositor);
        vm.stopPrank();
    }

    function testWithdrawBlockedDuringTradeCycle() public {
        Vault vault = _deployAndFund();

        vm.prank(curator);
        vault.startTradeCycle();

        // maxWithdraw should return 0
        assertEq(vault.maxWithdraw(depositor), 0);

        vm.prank(depositor);
        vm.expectRevert();
        vault.withdraw(100e6, depositor, depositor);
    }

    function testDepositAllowedAfterTradeCycleEnds() public {
        Vault vault = _deployAndFund();

        vm.prank(curator);
        vault.startTradeCycle();

        vm.prank(curator);
        vault.endTradeCycle();

        // Deposit should work again
        token.mint(depositor, 200e6);
        vm.startPrank(depositor);
        token.approve(address(vault), 200e6);
        vault.deposit(200e6, depositor);
        vm.stopPrank();

        assertEq(vault.totalAssets(), 1200e6);
    }

    function testCannotEndCycleWithOpenPositions() public {
        Vault vault = _deployAndFund();

        vm.startPrank(curator);
        vault.startTradeCycle();
        vault.openPosition(500e6);

        vm.expectRevert("Vault: close all positions first");
        vault.endTradeCycle();
        vm.stopPrank();
    }

    function testPositionRequiresTradeCycle() public {
        Vault vault = _deployAndFund();

        // Without trade cycle, openPosition should fail
        vm.prank(curator);
        vm.expectRevert("Vault: trade cycle not active");
        vault.openPosition(500e6);
    }

    // --- Position management tests (with trade cycle) ---

    function testOpenPosition() public {
        Vault vault = _deployAndFund();

        vm.startPrank(curator);
        vault.startTradeCycle();
        uint256 posId = vault.openPosition(600e6);
        vm.stopPrank();

        assertEq(posId, 0);
        assertEq(token.balanceOf(address(vault)), 400e6);
        assertEq(vault.totalDeployed(), 600e6);
        assertEq(vault.totalAssets(), 1000e6);

        (uint256 alloc, bool active,) = vault.positions(0);
        assertEq(alloc, 600e6);
        assertTrue(active);
    }

    function testClosePosition() public {
        Vault vault = _deployAndFund();

        vm.startPrank(curator);
        vault.startTradeCycle();
        vault.openPosition(600e6);
        vault.closePosition(0);
        vm.stopPrank();

        assertEq(token.balanceOf(address(vault)), 1000e6);
        assertEq(vault.totalDeployed(), 0);
        (, bool active,) = vault.positions(0);
        assertFalse(active);
    }

    function testRebalancePosition() public {
        Vault vault = _deployAndFund();

        vm.startPrank(curator);
        vault.startTradeCycle();
        vault.openPosition(600e6);
        vault.rebalancePosition(0);
        vm.stopPrank();

        (, bool oldActive,) = vault.positions(0);
        assertFalse(oldActive);

        (uint256 newAlloc, bool newActive,) = vault.positions(1);
        assertEq(newAlloc, 600e6);
        assertTrue(newActive);
        assertEq(vault.totalDeployed(), 600e6);
    }

    function testFullCycleFlow() public {
        Vault vault = _deployAndFund();

        // 1. Curator starts trade cycle
        vm.startPrank(curator);
        vault.startTradeCycle();

        // 2. Open positions
        vault.openPosition(400e6);
        vault.openPosition(300e6);
        assertEq(vault.totalDeployed(), 700e6);

        // 3. Rebalance one
        vault.rebalancePosition(0);

        // 4. Close all
        vault.closePosition(2); // rebalanced new id
        vault.closePosition(1);
        assertEq(vault.totalDeployed(), 0);

        // 5. End trade cycle
        vault.endTradeCycle();
        vm.stopPrank();

        // 6. Depositor can withdraw
        vm.prank(depositor);
        vault.withdraw(1000e6, depositor, depositor);
        assertEq(token.balanceOf(depositor), 1000e6);
    }

    function testOnlyCuratorCanManagePositions() public {
        Vault vault = _deployAndFund();

        vm.prank(curator);
        vault.startTradeCycle();

        vm.prank(depositor);
        vm.expectRevert("Vault: caller is not the curator");
        vault.openPosition(500e6);
    }
}
