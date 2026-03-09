// Per-chain deployed contract addresses
const CHAIN_CONTRACTS: Record<number, { factory: `0x${string}`; registry: `0x${string}`; mockToken: `0x${string}` }> = {
  // Arbitrum
  42161: {
    factory: "0xa47458cc3ef991cccb92127412be1e5a43696773",
    registry: "0x544ee768e3533ef71d2917fb47bf35c3c75fc983",
    mockToken: "0x682e1d4a863f2e6b2c72a24daa1a7691de227a19",
  },
  // Base
  8453: {
    factory: "0xafc339a01252590c89df7f5611e6d2671b7fc2ad",
    registry: "0x85c54d8dea20032d8a1b22f51c0d513225f21d0a",
    mockToken: "0x99a72d58f0a80391dfb761223dcb88d8d05c1420",
  },
  // Berachain
  80094: {
    factory: "0x174cc5db0f4dfcb5ed564e990d30173369412a75",
    registry: "0x9bb83ce87830dfc3ba76e10a9fb2516e2bb25fee",
    mockToken: "0x4da27d5aa7c15a06529718d4c129a49ee69b41ce",
  },
};

export function getContractAddresses(chainId: number | undefined) {
  const contracts = chainId ? CHAIN_CONTRACTS[chainId] : undefined;
  const zero = "0x0000000000000000000000000000000000000000" as `0x${string}`;
  return {
    factory: contracts?.factory ?? zero,
    registry: contracts?.registry ?? zero,
    mockToken: contracts?.mockToken ?? zero,
  };
}

export function isSupportedChain(chainId: number | undefined): boolean {
  return chainId !== undefined && chainId in CHAIN_CONTRACTS;
}

export const mockTokenAbi = [
  {
    type: "function",
    name: "mint",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "approve",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "balanceOf",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "allowance",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
] as const;

export const vaultFactoryAbi = [
  {
    type: "function",
    name: "deployVault",
    inputs: [
      { name: "strategyId", type: "uint8" },
      {
        name: "infra",
        type: "tuple",
        components: [
          { name: "chain", type: "string" },
          { name: "collateralAsset", type: "string" },
          { name: "borrowAsset", type: "string" },
          { name: "perpUnderlying", type: "string" },
          { name: "oracleSource", type: "string" },
        ],
      },
      {
        name: "risk",
        type: "tuple",
        components: [
          { name: "targetLTV", type: "uint16" },
          { name: "maxLTV", type: "uint16" },
          { name: "liquidationBuffer", type: "uint16" },
          { name: "stopLossLevel", type: "uint16" },
          { name: "maxConcentration", type: "uint16" },
        ],
      },
      {
        name: "exec",
        type: "tuple",
        components: [
          { name: "rebalanceThreshold", type: "uint16" },
          { name: "fundingFilter", type: "uint16" },
          { name: "emergencyOracleDeviation", type: "uint16" },
          { name: "emergencyFundingSpike", type: "uint16" },
          { name: "emergencyLiquidityDrop", type: "uint16" },
        ],
      },
    ],
    outputs: [{ name: "vaultAddress", type: "address" }],
    stateMutability: "nonpayable",
  },
  {
    type: "event",
    name: "VaultDeployed",
    inputs: [
      { name: "vaultAddress", type: "address", indexed: true },
      { name: "curator", type: "address", indexed: true },
      { name: "strategyId", type: "uint8", indexed: true },
      { name: "strategyContract", type: "address", indexed: false },
      { name: "timestamp", type: "uint256", indexed: false },
    ],
  },
] as const;

export const vaultRegistryAbi = [
  {
    type: "function",
    name: "getAllVaults",
    inputs: [],
    outputs: [{ name: "", type: "address[]" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getVaultCount",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getVaultRecord",
    inputs: [{ name: "vault", type: "address" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "vaultAddress", type: "address" },
          { name: "curatorAddress", type: "address" },
          { name: "strategyId", type: "uint8" },
          { name: "deploymentTimestamp", type: "uint256" },
          { name: "parameterSnapshot", type: "bytes" },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getVaultsByCurator",
    inputs: [{ name: "curator", type: "address" }],
    outputs: [{ name: "", type: "address[]" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getVaultsByStrategy",
    inputs: [{ name: "strategyId", type: "uint8" }],
    outputs: [{ name: "", type: "address[]" }],
    stateMutability: "view",
  },
] as const;

export const vaultAbi = [
  {
    type: "function",
    name: "curator",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "strategyId",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "deployedAt",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "totalAssets",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "totalDeployed",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getActivePositionIds",
    inputs: [],
    outputs: [{ name: "", type: "uint256[]" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "positions",
    inputs: [{ name: "", type: "uint256" }],
    outputs: [
      { name: "allocation", type: "uint256" },
      { name: "active", type: "bool" },
      { name: "openedAt", type: "uint256" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "openPosition",
    inputs: [{ name: "allocation", type: "uint256" }],
    outputs: [{ name: "positionId", type: "uint256" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "closePosition",
    inputs: [{ name: "positionId", type: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "rebalancePosition",
    inputs: [{ name: "positionId", type: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  // Trade cycle
  {
    type: "function",
    name: "tradeCycleActive",
    inputs: [],
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "tradeCycleStartedAt",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "startTradeCycle",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "endTradeCycle",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  // ERC4626
  {
    type: "function",
    name: "deposit",
    inputs: [
      { name: "assets", type: "uint256" },
      { name: "receiver", type: "address" },
    ],
    outputs: [{ name: "shares", type: "uint256" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "withdraw",
    inputs: [
      { name: "assets", type: "uint256" },
      { name: "receiver", type: "address" },
      { name: "owner", type: "address" },
    ],
    outputs: [{ name: "shares", type: "uint256" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "balanceOf",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "asset",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getInfraParams",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "chain", type: "string" },
          { name: "collateralAsset", type: "string" },
          { name: "borrowAsset", type: "string" },
          { name: "perpUnderlying", type: "string" },
          { name: "oracleSource", type: "string" },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getRiskParams",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "targetLTV", type: "uint16" },
          { name: "maxLTV", type: "uint16" },
          { name: "liquidationBuffer", type: "uint16" },
          { name: "stopLossLevel", type: "uint16" },
          { name: "maxConcentration", type: "uint16" },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getExecParams",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "rebalanceThreshold", type: "uint16" },
          { name: "fundingFilter", type: "uint16" },
          { name: "emergencyOracleDeviation", type: "uint16" },
          { name: "emergencyFundingSpike", type: "uint16" },
          { name: "emergencyLiquidityDrop", type: "uint16" },
        ],
      },
    ],
    stateMutability: "view",
  },
] as const;
