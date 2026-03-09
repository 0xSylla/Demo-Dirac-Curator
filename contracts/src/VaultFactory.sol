// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./Vault.sol";
import "./MockStrategy.sol";
import "./VaultRegistry.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @title Dirac Vault Factory
/// @notice Deploys Vault + MockStrategy instances and registers them in the VaultRegistry.
contract VaultFactory {
    VaultRegistry public immutable registry;
    address public owner;

    /// @notice Default underlying asset for vaults (MockToken address).
    address public defaultAsset;

    event VaultDeployed(
        address indexed vaultAddress,
        address indexed curator,
        uint8 indexed strategyId,
        address strategyContract,
        uint256 timestamp
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "VaultFactory: caller is not the owner");
        _;
    }

    constructor(address _registry, address _defaultAsset) {
        registry = VaultRegistry(_registry);
        owner = msg.sender;
        defaultAsset = _defaultAsset;
    }

    function setDefaultAsset(address _asset) external onlyOwner {
        defaultAsset = _asset;
    }

    /// @notice Deploy a new vault with the given strategy and parameters.
    /// @dev Anyone can deploy a vault (curator = msg.sender).
    function deployVault(
        uint8 strategyId,
        Vault.InfraParams calldata infra,
        Vault.RiskParams calldata risk,
        Vault.ExecParams calldata exec
    ) external returns (address vaultAddress) {
        require(strategyId >= 1 && strategyId <= 3, "VaultFactory: invalid strategyId");
        require(risk.maxLTV > risk.targetLTV, "VaultFactory: maxLTV must exceed targetLTV");
        require(risk.targetLTV > 0, "VaultFactory: targetLTV must be > 0");

        // Deploy Vault (ERC4626)
        Vault vault = new Vault(msg.sender, strategyId, IERC20(defaultAsset), infra, risk, exec);
        vaultAddress = address(vault);

        // Deploy MockStrategy linked to this vault
        MockStrategy strat = new MockStrategy(defaultAsset, vaultAddress);

        // Link strategy to vault
        vault.setStrategy(address(strat));

        // Register in registry
        bytes memory paramSnapshot = abi.encode(infra, risk, exec);
        registry.register(vaultAddress, msg.sender, strategyId, paramSnapshot);

        emit VaultDeployed(vaultAddress, msg.sender, strategyId, address(strat), block.timestamp);
    }
}
