# Dirac Curator Framework — Product Requirements Document

**Document:** Product Requirements Document (PRD)
**Agent:** Agent 1 — Product Analyst
**Version:** 1.2
**Status:** Draft — Ready for Development

| Field | Value |
|---|---|
| Scope | Proof of Concept — Dirac Curator Framework |
| Status | Draft — Ready for Development |
| Team | Developer, Project Manager, Supervisor |
| Dev Start | Monday |

---

## 1. Objective

This PRD defines the minimal requirements for the Dirac Curator Framework PoC. The goal is to demonstrate a functional curator interface where a vault can be deployed by selecting a strategy template and configuring parameters — no code required.

**PoC simplification rule:** The PoC does not execute real strategies. Vault contracts only store configuration parameters and simulate deployment. All external protocol integrations are mocked. The sole purpose of the PoC is to validate the configuration → deployment → registry pipeline. The PoC will be deployed on a local Hardhat test network. No public network deployment is required for the initial demonstration.

---

## 2. Curator Flow

The following 9-step flow is the canonical PoC flow. Every step must be completable through the frontend interface without the curator writing any code.

| Step | Stage | Description | Output |
|---|---|---|---|
| 1 | Interface Entry | Curator opens the Dirac Curator Interface | Session initialised |
| 2 | Strategy Selection | Curator selects one of three Delta Neutral strategy templates | `strategyId` stored |
| 3 | Parameter Configuration | Curator sets Infrastructure, Risk, and Execution parameters | `parameterSet` formed |
| 4 | Review | Curator reviews the full configuration summary before deploying | Curator confirms intent |
| 5 | Deploy Action | Curator clicks **Deploy Vault** | Transaction initiated |
| 6 | Factory Call | Frontend calls `VaultFactory.deployVault(strategyId, params)` | TX submitted on-chain |
| 7 | Vault Deployment | VaultFactory deploys a Vault instance configured with the selected `strategyId` and parameter set | Vault contract address emitted |
| 8 | Registry Registration | VaultFactory registers the vault in VaultRegistry | Registry entry written |
| 9 | Confirmation | Frontend queries VaultRegistry and displays the deployed vault | Curator sees confirmation |

---

## 3. Curator Permissions (PoC)

Curators are allowed to:

- Select a strategy template
- Configure parameters
- Deploy a vault
- View deployed vaults in the registry

Curators are not allowed to:

- Modify strategy code
- Move vault funds
- Upgrade contracts
- Modify vault parameters after deployment

All vault ownership and upgrade authority remains with the VaultFactory or protocol governance layer. This boundary is a core constraint of the security model and must be enforced at the contract level, not only the frontend.

---

## 4. Strategy Templates

The curator selects from three Delta Neutral strategy templates. Each template encodes a distinct approach to market exposure management. In the PoC, strategy logic is represented by a strategy identifier and a template parameter schema. No live execution logic is required.

All three strategy templates share the same parameter groups but may expose different subsets of parameters based on their configuration schema.

### Strategy Parameter Schema

Each strategy template defines a parameter schema describing which parameters are exposed to the curator. The frontend uses this schema to dynamically render the parameter configuration interface.

| Strategy Template | Parameter Exposure |
|---|---|
| Template 1 — Delta Neutral Baseline | Minimal parameter subset (Infrastructure + core Risk parameters) |
| Template 2 — Delta Neutral Dynamic | Template 1 parameters plus additional Execution parameters including the Funding Filter |
| Template 3 — Delta Neutral Multi-Leg | Full parameter set across all three configuration groups |

For the PoC, strategy schemas are defined in a frontend configuration file. On-chain storage of schemas will be evaluated in later protocol versions.

### Strategy Template 1 — Delta Neutral Baseline

- Baseline delta-neutral configuration
- Symmetric long/short exposure with fixed rebalancing bands
- Intended for low-volatility, stable environments
- Lowest parameter surface area; recommended starting point for the PoC demo

### Strategy Template 2 — Delta Neutral Dynamic

- Dynamic hedging variant
- Adjusts hedge ratio based on a simulated volatility signal
- More responsive than Template 1; higher simulated execution frequency
- Introduces the funding filter parameter

### Strategy Template 3 — Delta Neutral Multi-Leg

- Multi-leg delta neutral with layered exposure
- Incorporates a funding rate capture component
- Highest complexity; largest parameter surface area
- Exposes all parameters across all three configuration groups

---

## 5. Parameter Configuration

After selecting a strategy template, the curator configures three parameter groups. Each group is presented as a distinct step or section in the interface.

### 5.1 Infrastructure Parameters

These parameters define the operational environment of the vault.

| Parameter | Type | PoC Example Values |
|---|---|---|
| Chain | Enum | Arbitrum \| Base \| Berachain |
| Collateral Asset | Enum | wETH \| wBTC \| wBERA |
| Borrow Asset | Enum | USDC \| USDT |
| Perp Underlying | Enum | ETH \| BTC \| BERA |
| Oracle Source | Enum | Chainlink \| Pyth \| Redstone |

> For the PoC, all protocol adapters and oracle sources are mocked. The enum selection records the curator's intent without triggering live integrations.

### 5.2 Risk Parameters

These parameters define the risk boundaries the vault operates within.

| Parameter | Type | PoC Example Value |
|---|---|---|
| Target LTV | Percentage | 60% |
| Max LTV | Percentage | 70% |
| Liquidation Buffer | Percentage | 5% |
| Stop Loss Level | Percentage | Configurable |
| Max Concentration | Percentage | Configurable |

> Risk parameters are stored in the vault contract and emitted in the `VaultDeployed` event. No live risk enforcement is implemented in the PoC.

### 5.3 Execution Parameters

These parameters define how and when the strategy rebalances or pauses.

| Parameter | Type | PoC Example Value |
|---|---|---|
| Rebalance Threshold | Price deviation % | 2% |
| Funding Filter | Max funding APR | Deploy only if funding < 20% APR |
| Emergency Pause — Oracle Deviation | Threshold | > 5% deviation |
| Emergency Pause — Funding Spike | Threshold | > 50% APR |
| Emergency Pause — Liquidity Drop | Threshold | Below configurable floor |

> Execution parameters are stored in the vault contract. In the PoC, the rebalancing engine and emergency pause conditions are simulated and do not trigger live actions.

---

## 6. User Stories

| ID | As a… | I want to… | So that… | Priority |
|---|---|---|---|---|
| US-01 | Curator | Select any of the 3 strategy templates from a menu | I can configure the right parameter set for my intent | Must |
| US-02 | Curator | Configure infrastructure, risk, and execution parameters | My vault reflects my specifications | Must |
| US-03 | Curator | Review a configuration summary before deploying | I can verify my inputs before committing on-chain | Must |
| US-04 | Curator | Deploy a vault from the configured parameters | An on-chain vault is created without writing code | Must |
| US-05 | Curator | See my deployed vault in the VaultRegistry immediately | I have an auditable record of the deployment | Must |
| US-06 | Curator | Query vault parameters post-deployment | I can verify the stored configuration at any time | Should |
| US-07 | Curator | See which strategy template a vault is based on | I understand the risk profile of each deployed vault | Should |
| US-08 | Developer | Use mock protocol adapters for all external integrations | The PoC can be built without live external dependencies | Must |

---

## 7. Vault Deployment Simulation

Vault deployment in the PoC is a simulated on-chain interaction. The VaultFactory receives a `strategyId` and a `parameterSet`, deploys a Vault contract that stores those parameters, and emits a `VaultDeployed` event. No live external protocol calls are made.

### Deployment Sequence

1. Curator submits `strategyId` and `parameterSet` via the frontend review screen
2. Frontend calls `VaultFactory.deployVault(strategyId, params)`
3. VaultFactory validates params against the strategy template schema
4. VaultFactory deploys a new Vault contract instance storing the parameter set
5. VaultFactory calls `VaultRegistry.register(vaultAddress, curatorAddress, strategyId, params)`
6. `VaultDeployed` event is emitted with the vault address and strategy ID
7. Frontend listens for the event, queries VaultRegistry, and displays confirmation

---

## 8. Vault Registry

The VaultRegistry is an on-chain store of all vaults deployed through the VaultFactory. It provides a queryable, auditable index of all curator deployments.

### Stored Per Vault

| Field | Description |
|---|---|
| `vaultAddress` | Address of the deployed Vault contract |
| `curatorAddress` | Address of the curator who deployed the vault |
| `strategyId` | Identifier of the strategy template used |
| `deploymentTimestamp` | Block timestamp at time of deployment |
| `parameterSnapshot` | Stored parameter set or reference (calldata / IPFS hash) |

### Minimal Registry Interface

```solidity
function register(address vault, address curator, uint8 strategyId, bytes calldata params) external;
function getVaultsByStrategy(uint8 strategyId) external view returns (address[] memory);
function getVaultsByCurator(address curator) external view returns (address[] memory);
function getVaultParams(address vault) external view returns (bytes memory);
```

---

## 9. Acceptance Criteria

| AC | Criterion | Priority | Notes |
|---|---|---|---|
| AC-01 | Curator can select any of the 3 strategy templates without error | Must | |
| AC-02 | All parameter groups (Infrastructure, Risk, Execution) are configurable via the frontend | Must | Defaults acceptable for non-critical fields |
| AC-03 | Configuration summary screen displays all selected values before deployment | Must | |
| AC-04 | `deployVault` transaction is submitted and confirmed on local testnet | Must | Hardhat local network acceptable for PoC |
| AC-05 | `VaultDeployed` event is emitted with correct vault address and strategy ID | Must | |
| AC-06 | Deployed vault appears in VaultRegistry immediately post-deployment | Must | |
| AC-07 | Registry returns correct curator address, strategy ID, and deployment timestamp | Must | |
| AC-08 | Vault parameter snapshot is readable from registry or vault contract | Should | |
| AC-09 | Frontend handles invalid parameter input with informative error messages | Should | |
| AC-10 | All external protocol calls return mock responses without errors | Must | |

---

## 10. Mocked Integrations

The following components are deliberately mocked for the PoC. Real integrations will be specified in subsequent development phases.

| Component | PoC Treatment | Future Integration |
|---|---|---|
| Lending Protocol | Mock adapter returning fixed yield rates | Aave v3, Compound, Euler |
| Price Oracle | Mock contract returning static prices | Chainlink, Pyth, Redstone |
| Perps Protocol | Mock position manager, no live trades | GMX, dYdX, Synthetix Perps |
| Rebalancing Engine | Simulated trigger, no live execution | Keeper network or Gelato |
| Emergency Pause | Condition stored, not enforced | Monitored keeper with circuit breaker |
| Vault Strategy Logic | Parameterised stub only | Audited strategy contracts |

---

## 11. Team

- **Developer** — smart contract implementation, frontend wiring
- **Project Manager** — scope definition, documentation, testing and coordination
- **Supervisor** — founder-level product supervision, architecture validation, and final decision-making

---

## 12. Open Questions

- What is the minimal parameter validation logic required in the contract vs. the frontend?
- Should the VaultRegistry emit events only, or maintain a full on-chain mapping?
- Is a curator wallet connection required for the PoC demo, or is a hardcoded address acceptable?
- Should the parameter snapshot in the registry be stored as raw bytes, a struct, or an IPFS reference?

> **Resolved:** Strategy template schemas will be defined in a frontend configuration file for the PoC. On-chain schema storage is deferred to later protocol versions.
