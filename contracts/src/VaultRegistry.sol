// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Dirac Vault Registry
/// @notice On-chain index of all vaults deployed through the VaultFactory.
contract VaultRegistry {
    struct VaultRecord {
        address vaultAddress;
        address curatorAddress;
        uint8 strategyId;
        uint256 deploymentTimestamp;
        bytes parameterSnapshot;
    }

    address public factory;
    address public owner;

    mapping(address => VaultRecord) public vaultRecords;
    address[] public allVaults;
    mapping(uint8 => address[]) internal vaultsByStrategy;
    mapping(address => address[]) internal vaultsByCurator;

    event VaultRegistered(
        address indexed vaultAddress,
        address indexed curatorAddress,
        uint8 indexed strategyId,
        uint256 deploymentTimestamp
    );

    modifier onlyFactory() {
        require(msg.sender == factory, "VaultRegistry: caller is not the factory");
        _;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "VaultRegistry: caller is not the owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function setFactory(address _factory) external onlyOwner {
        factory = _factory;
    }

    function register(
        address vault,
        address curator,
        uint8 strategyId,
        bytes calldata params
    ) external onlyFactory {
        VaultRecord memory record = VaultRecord({
            vaultAddress: vault,
            curatorAddress: curator,
            strategyId: strategyId,
            deploymentTimestamp: block.timestamp,
            parameterSnapshot: params
        });

        vaultRecords[vault] = record;
        allVaults.push(vault);
        vaultsByStrategy[strategyId].push(vault);
        vaultsByCurator[curator].push(vault);

        emit VaultRegistered(vault, curator, strategyId, block.timestamp);
    }

    function getVaultsByStrategy(uint8 strategyId) external view returns (address[] memory) {
        return vaultsByStrategy[strategyId];
    }

    function getVaultsByCurator(address curator) external view returns (address[] memory) {
        return vaultsByCurator[curator];
    }

    function getVaultParams(address vault) external view returns (bytes memory) {
        return vaultRecords[vault].parameterSnapshot;
    }

    function getVaultRecord(address vault) external view returns (VaultRecord memory) {
        return vaultRecords[vault];
    }

    function getAllVaults() external view returns (address[] memory) {
        return allVaults;
    }

    function getVaultCount() external view returns (uint256) {
        return allVaults.length;
    }
}
