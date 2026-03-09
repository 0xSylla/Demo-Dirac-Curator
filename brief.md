# Dirac Curator Framework — PoC Brief

**Document:** Product Brief
**Agent:** Agent 1 — Product Analyst
**Version:** 1.2
**Status:** Draft — Ready for Development

---

## 1. Executive Summary

The Dirac Curator Framework is a no-code vault deployment system that enables curators to launch on-chain strategy vaults by selecting a strategy template and configuring parameters through a structured interface — without writing smart contract code.

This PoC demonstrates the core curator flow end-to-end: strategy template selection, parameter configuration, vault deployment simulation, and vault registry. The scope is intentionally minimal to validate the concept and provide a working foundation for the development team starting Monday.

The PoC does not execute real strategies. Vault contracts store configuration parameters and simulate deployment. All external protocol integrations are mocked. The purpose is to validate the configuration → deployment → registry pipeline. The PoC will be deployed on a local Hardhat test network. No public network deployment is required for the initial demonstration.

---

## 2. Problem Statement

Deploying a DeFi strategy vault today requires deep smart contract expertise. This creates a high barrier for experienced risk managers, fund operators, and protocol strategists who understand what they want to build but cannot express it in Solidity.

The Dirac Curator Framework decouples strategy intent from technical execution — enabling curators to configure and deploy vaults through a guided, parameterised interface.

---

## 3. Target User — The Curator

A Curator is a risk-aware operator who:

- Understands yield strategies and delta-neutral mechanics
- Can configure parameters such as leverage, thresholds, and rebalancing logic
- Does not write or audit smart contracts
- Needs a governed, auditable, and repeatable deployment flow

---

## 4. Curator Flow

The following is the canonical end-to-end flow for the PoC:

1. Curator opens the Dirac Curator Interface
2. Curator selects a Strategy Template
3. Curator configures parameters (Infrastructure, Risk, Execution)
4. Curator reviews the configuration summary
5. Curator clicks **Deploy Vault**
6. Frontend calls `VaultFactory.deployVault(strategyId, params)`
7. VaultFactory deploys a Vault instance configured with the selected `strategyId` and parameter set
8. VaultFactory registers the vault in VaultRegistry
9. Frontend queries VaultRegistry and displays the deployed vault to the curator

---

## 5. PoC Scope

### In Scope

- Strategy template selection UI (3 Delta Neutral strategy templates)
- Parameter configuration — Infrastructure, Risk, and Execution parameter groups
- Vault deployment simulation — vault contracts store parameters, no live external integrations
- Vault registry — on-chain record of deployed vaults with curator address, strategy ID, timestamp, and parameter snapshot
- Basic frontend to drive the full curator flow

### Out of Scope (Mocked or Deferred)

- Live lending protocol integrations (Aave, Compound, etc.)
- Live oracle price feeds (Chainlink, Pyth, Redstone, etc.)
- Live perpetuals integrations (GMX, dYdX, etc.)
- Real strategy execution logic
- Production access control and permissioning beyond basic role stubs
- Security audits and formal verification
- Multi-chain deployments

---

## 6. Success Criteria

The PoC is considered successful when all of the following conditions are met:

1. A curator completes the full 9-step flow from strategy template selection to registry confirmation without writing code
2. Vault parameters are stored on-chain and are readable post-deployment
3. The deployed vault is visible and queryable in the VaultRegistry
4. The system supports all three Delta Neutral strategy templates through a unified configuration interface
5. The configuration → deployment → registry pipeline is demonstrably functional end-to-end

---

## 7. Team

- **Developer** — smart contract implementation, frontend wiring
- **Project Manager** — scope definition, documentation, testing and coordination
- **Supervisor** — founder-level product supervision, architecture validation, and final decision-making

---

## 8. Indicative Timeline

| Phase | Activity | Owner | Start |
|---|---|---|---|
| Documentation | Brief + PRD + Architecture | PM + Supervisor | Now |
| PoC Development | Smart contracts + Frontend | Developer | Monday |
| Internal Demo | End-to-end curator flow walkthrough | Full team | TBD |
