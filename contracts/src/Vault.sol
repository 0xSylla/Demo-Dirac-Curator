// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./MockStrategy.sol";

/// @title Dirac Curator Vault (ERC4626)
/// @notice Users deposit/withdraw via ERC4626. Curator manages positions via open/close/rebalance.
///         During an active trade cycle, deposits and withdrawals are blocked.
contract Vault is ERC4626 {
    using SafeERC20 for IERC20;

    address public immutable curator;
    uint8 public immutable strategyId;
    uint256 public immutable deployedAt;
    MockStrategy public strategy;

    // --- Trade Cycle ---
    bool public tradeCycleActive;
    uint256 public tradeCycleStartedAt;

    // --- Configuration Parameters ---
    string public chain;
    string public collateralAsset;
    string public borrowAsset;
    string public perpUnderlying;
    string public oracleSource;

    uint16 public targetLTV;
    uint16 public maxLTV;
    uint16 public liquidationBuffer;
    uint16 public stopLossLevel;
    uint16 public maxConcentration;

    uint16 public rebalanceThreshold;
    uint16 public fundingFilter;
    uint16 public emergencyOracleDeviation;
    uint16 public emergencyFundingSpike;
    uint16 public emergencyLiquidityDrop;

    // --- Position tracking ---
    struct Position {
        uint256 allocation;
        bool active;
        uint256 openedAt;
    }

    uint256 public nextPositionId;
    mapping(uint256 => Position) public positions;
    uint256[] public activePositionIds;

    // --- Parameter structs (used by factory) ---
    struct InfraParams {
        string chain;
        string collateralAsset;
        string borrowAsset;
        string perpUnderlying;
        string oracleSource;
    }

    struct RiskParams {
        uint16 targetLTV;
        uint16 maxLTV;
        uint16 liquidationBuffer;
        uint16 stopLossLevel;
        uint16 maxConcentration;
    }

    struct ExecParams {
        uint16 rebalanceThreshold;
        uint16 fundingFilter;
        uint16 emergencyOracleDeviation;
        uint16 emergencyFundingSpike;
        uint16 emergencyLiquidityDrop;
    }

    // --- Events ---
    event PositionOpened(uint256 indexed positionId, uint256 allocation);
    event PositionClosed(uint256 indexed positionId, uint256 amount);
    event PositionRebalanced(uint256 indexed positionId, uint256 oldAllocation, uint256 newAllocation);
    event StrategySet(address strategy);
    event TradeCycleStarted(uint256 timestamp);
    event TradeCycleEnded(uint256 timestamp);

    modifier onlyCurator() {
        require(msg.sender == curator, "Vault: caller is not the curator");
        _;
    }

    modifier requireTradeCycle() {
        require(tradeCycleActive, "Vault: trade cycle not active");
        _;
    }

    constructor(
        address _curator,
        uint8 _strategyId,
        IERC20 _asset,
        InfraParams memory infra,
        RiskParams memory risk,
        ExecParams memory exec
    )
        ERC4626(_asset)
        ERC20(
            string.concat("Dirac Vault ", infra.collateralAsset),
            string.concat("dv", infra.collateralAsset)
        )
    {
        curator = _curator;
        strategyId = _strategyId;
        deployedAt = block.timestamp;

        chain = infra.chain;
        collateralAsset = infra.collateralAsset;
        borrowAsset = infra.borrowAsset;
        perpUnderlying = infra.perpUnderlying;
        oracleSource = infra.oracleSource;

        targetLTV = risk.targetLTV;
        maxLTV = risk.maxLTV;
        liquidationBuffer = risk.liquidationBuffer;
        stopLossLevel = risk.stopLossLevel;
        maxConcentration = risk.maxConcentration;

        rebalanceThreshold = exec.rebalanceThreshold;
        fundingFilter = exec.fundingFilter;
        emergencyOracleDeviation = exec.emergencyOracleDeviation;
        emergencyFundingSpike = exec.emergencyFundingSpike;
        emergencyLiquidityDrop = exec.emergencyLiquidityDrop;
    }

    /// @notice Called by the factory after deployment to link the MockStrategy.
    function setStrategy(address _strategy) external {
        require(address(strategy) == address(0), "Vault: strategy already set");
        strategy = MockStrategy(_strategy);
        emit StrategySet(_strategy);
    }

    // --- Trade Cycle ---

    /// @notice Curator starts a trade cycle. Blocks deposits/withdrawals until ended.
    function startTradeCycle() external onlyCurator {
        require(!tradeCycleActive, "Vault: trade cycle already active");
        tradeCycleActive = true;
        tradeCycleStartedAt = block.timestamp;
        emit TradeCycleStarted(block.timestamp);
    }

    /// @notice Curator ends the trade cycle. All positions must be closed first.
    function endTradeCycle() external onlyCurator {
        require(tradeCycleActive, "Vault: no active trade cycle");
        require(activePositionIds.length == 0, "Vault: close all positions first");
        tradeCycleActive = false;
        emit TradeCycleEnded(block.timestamp);
    }

    // --- ERC4626 overrides to block during trade cycle ---

    function maxDeposit(address owner) public view override returns (uint256) {
        if (tradeCycleActive) return 0;
        return super.maxDeposit(owner);
    }

    function maxMint(address owner) public view override returns (uint256) {
        if (tradeCycleActive) return 0;
        return super.maxMint(owner);
    }

    function maxWithdraw(address owner) public view override returns (uint256) {
        if (tradeCycleActive) return 0;
        return super.maxWithdraw(owner);
    }

    function maxRedeem(address owner) public view override returns (uint256) {
        if (tradeCycleActive) return 0;
        return super.maxRedeem(owner);
    }

    // --- Curator position management (requires active trade cycle) ---

    /// @notice Open a new position: send `allocation` of underlying to the MockStrategy.
    function openPosition(uint256 allocation) external onlyCurator requireTradeCycle returns (uint256 positionId) {
        require(allocation > 0, "Vault: zero allocation");
        IERC20 underlying = IERC20(asset());
        require(underlying.balanceOf(address(this)) >= allocation, "Vault: insufficient idle funds");

        positionId = nextPositionId++;
        positions[positionId] = Position(allocation, true, block.timestamp);
        activePositionIds.push(positionId);

        underlying.safeIncreaseAllowance(address(strategy), allocation);
        strategy.deposit(allocation);

        emit PositionOpened(positionId, allocation);
    }

    /// @notice Close a position: pull funds back from MockStrategy.
    function closePosition(uint256 positionId) external onlyCurator requireTradeCycle {
        _closePosition(positionId);
    }

    /// @notice Rebalance = close old position, open new one with same allocation.
    function rebalancePosition(uint256 positionId) external onlyCurator requireTradeCycle {
        Position memory pos = positions[positionId];
        require(pos.active, "Vault: position not active");
        uint256 allocation = pos.allocation;

        _closePosition(positionId);

        IERC20 underlying = IERC20(asset());
        require(underlying.balanceOf(address(this)) >= allocation, "Vault: insufficient funds after close");

        uint256 newId = nextPositionId++;
        positions[newId] = Position(allocation, true, block.timestamp);
        activePositionIds.push(newId);

        underlying.safeIncreaseAllowance(address(strategy), allocation);
        strategy.deposit(allocation);

        emit PositionRebalanced(positionId, allocation, allocation);
        emit PositionOpened(newId, allocation);
    }

    // --- View helpers ---

    function getActivePositionIds() external view returns (uint256[] memory) {
        return activePositionIds;
    }

    function totalDeployed() external view returns (uint256) {
        return address(strategy) != address(0) ? strategy.totalHeld() : 0;
    }

    function totalAssets() public view override returns (uint256) {
        uint256 idle = IERC20(asset()).balanceOf(address(this));
        uint256 deployed = address(strategy) != address(0) ? strategy.totalHeld() : 0;
        return idle + deployed;
    }

    function getInfraParams() external view returns (InfraParams memory) {
        return InfraParams(chain, collateralAsset, borrowAsset, perpUnderlying, oracleSource);
    }

    function getRiskParams() external view returns (RiskParams memory) {
        return RiskParams(targetLTV, maxLTV, liquidationBuffer, stopLossLevel, maxConcentration);
    }

    function getExecParams() external view returns (ExecParams memory) {
        return ExecParams(
            rebalanceThreshold, fundingFilter, emergencyOracleDeviation,
            emergencyFundingSpike, emergencyLiquidityDrop
        );
    }

    // --- Internal ---

    function _closePosition(uint256 positionId) internal {
        Position storage pos = positions[positionId];
        require(pos.active, "Vault: position not active");

        uint256 amount = pos.allocation;
        pos.active = false;

        strategy.withdraw(amount, address(this));

        for (uint256 i = 0; i < activePositionIds.length; i++) {
            if (activePositionIds[i] == positionId) {
                activePositionIds[i] = activePositionIds[activePositionIds.length - 1];
                activePositionIds.pop();
                break;
            }
        }

        emit PositionClosed(positionId, amount);
    }
}
