export interface StrategyTemplate {
  id: 1 | 2 | 3;
  name: string;
  description: string;
  complexity: "Low" | "Medium" | "High";
  exposedParams: {
    infra: boolean;
    risk: ("targetLTV" | "maxLTV" | "liquidationBuffer" | "stopLossLevel" | "maxConcentration")[];
    exec: ("rebalanceThreshold" | "fundingFilter" | "emergencyOracleDeviation" | "emergencyFundingSpike" | "emergencyLiquidityDrop")[];
  };
}

export const STRATEGY_TEMPLATES: StrategyTemplate[] = [
  {
    id: 1,
    name: "Delta Neutral Baseline",
    description:
      "Symmetric long/short exposure with fixed rebalancing bands. Intended for low-volatility, stable environments. Lowest parameter surface area.",
    complexity: "Low",
    exposedParams: {
      infra: true,
      risk: ["targetLTV", "maxLTV", "liquidationBuffer"],
      exec: ["rebalanceThreshold"],
    },
  },
  {
    id: 2,
    name: "Delta Neutral Dynamic",
    description:
      "Dynamic hedging variant that adjusts hedge ratio based on a simulated volatility signal. More responsive with higher execution frequency. Introduces the funding filter.",
    complexity: "Medium",
    exposedParams: {
      infra: true,
      risk: ["targetLTV", "maxLTV", "liquidationBuffer", "stopLossLevel"],
      exec: ["rebalanceThreshold", "fundingFilter", "emergencyOracleDeviation"],
    },
  },
  {
    id: 3,
    name: "Delta Neutral Multi-Leg",
    description:
      "Multi-leg delta neutral with layered exposure and funding rate capture. Highest complexity with full parameter surface area across all configuration groups.",
    complexity: "High",
    exposedParams: {
      infra: true,
      risk: ["targetLTV", "maxLTV", "liquidationBuffer", "stopLossLevel", "maxConcentration"],
      exec: [
        "rebalanceThreshold",
        "fundingFilter",
        "emergencyOracleDeviation",
        "emergencyFundingSpike",
        "emergencyLiquidityDrop",
      ],
    },
  },
];

export const INFRA_OPTIONS = {
  chain: ["Arbitrum", "Base", "Berachain"],
  collateralAsset: ["wETH", "wBTC", "wBERA"],
  borrowAsset: ["USDC", "USDT"],
  perpUnderlying: ["ETH", "BTC", "BERA"],
  oracleSource: ["Chainlink", "Pyth", "Redstone"],
};

export const RISK_PARAM_META: Record<string, { label: string; min: number; max: number; default: number; unit: string }> = {
  targetLTV: { label: "Target LTV", min: 1000, max: 9000, default: 6000, unit: "%" },
  maxLTV: { label: "Max LTV", min: 2000, max: 9500, default: 7000, unit: "%" },
  liquidationBuffer: { label: "Liquidation Buffer", min: 100, max: 2000, default: 500, unit: "%" },
  stopLossLevel: { label: "Stop Loss Level", min: 100, max: 5000, default: 1000, unit: "%" },
  maxConcentration: { label: "Max Concentration", min: 1000, max: 10000, default: 5000, unit: "%" },
};

export const EXEC_PARAM_META: Record<string, { label: string; min: number; max: number; default: number; unit: string }> = {
  rebalanceThreshold: { label: "Rebalance Threshold", min: 50, max: 1000, default: 200, unit: "%" },
  fundingFilter: { label: "Funding Filter (Max APR)", min: 100, max: 10000, default: 2000, unit: "% APR" },
  emergencyOracleDeviation: { label: "Emergency: Oracle Deviation", min: 100, max: 2000, default: 500, unit: "%" },
  emergencyFundingSpike: { label: "Emergency: Funding Spike", min: 1000, max: 10000, default: 5000, unit: "% APR" },
  emergencyLiquidityDrop: { label: "Emergency: Liquidity Drop", min: 100, max: 5000, default: 1000, unit: "bp" },
};
