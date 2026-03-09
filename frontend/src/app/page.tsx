"use client";

import { useState } from "react";
import { useAccount, useChainId, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import {
  STRATEGY_TEMPLATES,
  INFRA_OPTIONS,
  RISK_PARAM_META,
  EXEC_PARAM_META,
  type StrategyTemplate,
} from "@/lib/strategies";
import { getContractAddresses, isSupportedChain, vaultFactoryAbi } from "@/lib/contracts";
import Link from "next/link";

type Step = "strategy" | "infra" | "risk" | "exec" | "review" | "deploying" | "success";

interface InfraState {
  chain: string;
  collateralAsset: string;
  borrowAsset: string;
  perpUnderlying: string;
  oracleSource: string;
}

function bpsToDisplay(val: number): string {
  return (val / 100).toFixed(1) + "%";
}

export default function Home() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const { factory } = getContractAddresses(chainId);
  const supported = isSupportedChain(chainId);

  const [step, setStep] = useState<Step>("strategy");
  const [strategy, setStrategy] = useState<StrategyTemplate | null>(null);

  const [infra, setInfra] = useState<InfraState>({
    chain: "Arbitrum",
    collateralAsset: "wETH",
    borrowAsset: "USDC",
    perpUnderlying: "ETH",
    oracleSource: "Chainlink",
  });

  const [risk, setRisk] = useState<Record<string, number>>({
    targetLTV: 6000,
    maxLTV: 7000,
    liquidationBuffer: 500,
    stopLossLevel: 1000,
    maxConcentration: 5000,
  });

  const [exec, setExec] = useState<Record<string, number>>({
    rebalanceThreshold: 200,
    fundingFilter: 2000,
    emergencyOracleDeviation: 500,
    emergencyFundingSpike: 5000,
    emergencyLiquidityDrop: 1000,
  });

  const { data: hash, writeContract, error: writeError, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess, data: receipt } = useWaitForTransactionReceipt({ hash });

  const deployedVaultAddress = receipt?.logs?.[0]?.topics?.[1]
    ? ("0x" + receipt.logs[0].topics[1].slice(26)) as `0x${string}`
    : null;

  if (isSuccess && step === "deploying") {
    setStep("success");
  }

  function handleDeploy() {
    if (!strategy) return;
    setStep("deploying");
    writeContract({
      address: factory,
      abi: vaultFactoryAbi,
      functionName: "deployVault",
      args: [
        strategy.id,
        infra,
        {
          targetLTV: risk.targetLTV,
          maxLTV: risk.maxLTV,
          liquidationBuffer: risk.liquidationBuffer,
          stopLossLevel: risk.stopLossLevel,
          maxConcentration: risk.maxConcentration,
        },
        {
          rebalanceThreshold: exec.rebalanceThreshold,
          fundingFilter: exec.fundingFilter,
          emergencyOracleDeviation: exec.emergencyOracleDeviation,
          emergencyFundingSpike: exec.emergencyFundingSpike,
          emergencyLiquidityDrop: exec.emergencyLiquidityDrop,
        },
      ],
    });
  }

  function resetWizard() {
    setStep("strategy");
    setStrategy(null);
  }

  if (!isConnected) {
    return (
      <div className="text-center py-20">
        <h1 className="text-3xl font-bold mb-4 text-white">Dirac Curator Framework</h1>
        <p className="text-slate-300 mb-8">
          Deploy on-chain strategy vaults by selecting a template and configuring parameters — no code required.
        </p>
        <p className="text-slate-400">Connect your wallet to get started.</p>
      </div>
    );
  }

  if (!supported) {
    return (
      <div className="text-center py-20">
        <h1 className="text-2xl font-bold mb-4 text-white">Unsupported Network</h1>
        <p className="text-slate-400">
          Please switch to <strong className="text-orange-400">Arbitrum</strong>,{" "}
          <strong className="text-orange-400">Base</strong>, or{" "}
          <strong className="text-orange-400">Berachain</strong> using the network selector above.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Progress indicator */}
      {!["deploying", "success"].includes(step) && (
        <div className="flex items-center gap-2 mb-8 text-sm">
          {(["strategy", "infra", "risk", "exec", "review"] as Step[]).map((s, i) => {
            const labels: Record<string, string> = {
              strategy: "Strategy",
              infra: "Infrastructure",
              risk: "Risk",
              exec: "Execution",
              review: "Review",
            };
            const stepOrder = ["strategy", "infra", "risk", "exec", "review"];
            const currentIdx = stepOrder.indexOf(step);
            return (
              <div key={s} className="flex items-center gap-2">
                {i > 0 && <span className="text-slate-600">/</span>}
                <span
                  className={
                    step === s
                      ? "text-orange-400 font-medium"
                      : currentIdx > i
                      ? "text-slate-300"
                      : "text-slate-600"
                  }
                >
                  {labels[s]}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Step 1: Strategy Selection */}
      {step === "strategy" && (
        <div>
          <h2 className="text-2xl font-bold mb-2 text-white">Select Strategy Template</h2>
          <p className="text-slate-400 mb-6">Choose a delta-neutral strategy template for your vault.</p>
          <div className="grid gap-4">
            {STRATEGY_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.id}
                onClick={() => {
                  setStrategy(tmpl);
                  setStep("infra");
                }}
                className="text-left p-6 rounded-xl border border-slate-700 hover:border-orange-500 bg-slate-900/50 hover:bg-slate-800/70 transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-slate-100 group-hover:text-orange-400 transition-colors">
                    {tmpl.name}
                  </h3>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                      tmpl.complexity === "Low"
                        ? "bg-emerald-900/60 text-emerald-300"
                        : tmpl.complexity === "Medium"
                        ? "bg-amber-900/60 text-amber-300"
                        : "bg-rose-900/60 text-rose-300"
                    }`}
                  >
                    {tmpl.complexity} Complexity
                  </span>
                </div>
                <p className="text-sm text-slate-400">{tmpl.description}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Infrastructure Parameters */}
      {step === "infra" && strategy && (
        <div>
          <h2 className="text-2xl font-bold mb-2 text-white">Infrastructure Parameters</h2>
          <p className="text-slate-400 mb-6">Define the operational environment of your vault.</p>
          <div className="grid gap-4">
            {(Object.keys(INFRA_OPTIONS) as (keyof typeof INFRA_OPTIONS)[]).map((key) => (
              <div key={key}>
                <label className="block text-sm font-medium text-slate-300 mb-1.5 capitalize">
                  {key.replace(/([A-Z])/g, " $1").trim()}
                </label>
                <select
                  value={infra[key]}
                  onChange={(e) => setInfra({ ...infra, [key]: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2.5 text-white focus:border-orange-500 focus:outline-none"
                >
                  {INFRA_OPTIONS[key].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex gap-3 mt-8">
            <button onClick={() => setStep("strategy")} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
              Back
            </button>
            <button onClick={() => setStep("risk")} className="px-6 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-medium transition-colors">
              Next: Risk Parameters
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Risk Parameters */}
      {step === "risk" && strategy && (
        <div>
          <h2 className="text-2xl font-bold mb-2 text-white">Risk Parameters</h2>
          <p className="text-slate-400 mb-6">Define the risk boundaries your vault operates within.</p>
          <div className="grid gap-5">
            {strategy.exposedParams.risk.map((key) => {
              const meta = RISK_PARAM_META[key];
              return (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <label className="font-medium text-slate-200">{meta.label}</label>
                    <span className="text-orange-400 font-mono font-semibold">{bpsToDisplay(risk[key])}</span>
                  </div>
                  <input
                    type="range"
                    min={meta.min}
                    max={meta.max}
                    step={50}
                    value={risk[key]}
                    onChange={(e) => setRisk({ ...risk, [key]: Number(e.target.value) })}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{bpsToDisplay(meta.min)}</span>
                    <span>{bpsToDisplay(meta.max)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-3 mt-8">
            <button onClick={() => setStep("infra")} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
              Back
            </button>
            <button onClick={() => setStep("exec")} className="px-6 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-medium transition-colors">
              Next: Execution Parameters
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Execution Parameters */}
      {step === "exec" && strategy && (
        <div>
          <h2 className="text-2xl font-bold mb-2 text-white">Execution Parameters</h2>
          <p className="text-slate-400 mb-6">Define rebalancing and emergency pause conditions.</p>
          <div className="grid gap-5">
            {strategy.exposedParams.exec.map((key) => {
              const meta = EXEC_PARAM_META[key];
              return (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <label className="font-medium text-slate-200">{meta.label}</label>
                    <span className="text-orange-400 font-mono font-semibold">{bpsToDisplay(exec[key])}</span>
                  </div>
                  <input
                    type="range"
                    min={meta.min}
                    max={meta.max}
                    step={50}
                    value={exec[key]}
                    onChange={(e) => setExec({ ...exec, [key]: Number(e.target.value) })}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{bpsToDisplay(meta.min)}</span>
                    <span>{bpsToDisplay(meta.max)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-3 mt-8">
            <button onClick={() => setStep("risk")} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
              Back
            </button>
            <button onClick={() => setStep("review")} className="px-6 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-medium transition-colors">
              Review Configuration
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Review */}
      {step === "review" && strategy && (
        <div>
          <h2 className="text-2xl font-bold mb-2 text-white">Review Configuration</h2>
          <p className="text-slate-400 mb-6">Verify all parameters before deploying your vault.</p>

          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
              <h3 className="text-sm font-medium text-slate-400 mb-2">Strategy Template</h3>
              <p className="font-semibold text-white">{strategy.name}</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
              <h3 className="text-sm font-medium text-slate-400 mb-3">Infrastructure</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(infra).map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-slate-400 capitalize">{k.replace(/([A-Z])/g, " $1").trim()}</span>
                    <span className="font-mono text-white">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
              <h3 className="text-sm font-medium text-slate-400 mb-3">Risk Parameters</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {strategy.exposedParams.risk.map((key) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-slate-400">{RISK_PARAM_META[key].label}</span>
                    <span className="font-mono text-orange-400 font-semibold">{bpsToDisplay(risk[key])}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
              <h3 className="text-sm font-medium text-slate-400 mb-3">Execution Parameters</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {strategy.exposedParams.exec.map((key) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-slate-400">{EXEC_PARAM_META[key].label}</span>
                    <span className="font-mono text-orange-400 font-semibold">{bpsToDisplay(exec[key])}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-8">
            <button onClick={() => setStep("exec")} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
              Back
            </button>
            <button
              onClick={handleDeploy}
              className="px-8 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-bold text-lg transition-colors"
            >
              Deploy Vault
            </button>
          </div>
        </div>
      )}

      {/* Deploying */}
      {step === "deploying" && (
        <div className="text-center py-16">
          {isPending && (
            <>
              <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-lg text-white">Confirm the transaction in your wallet...</p>
            </>
          )}
          {isConfirming && (
            <>
              <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-lg text-white">Deploying vault...</p>
              <p className="text-sm text-slate-400 mt-2 font-mono break-all">{hash}</p>
            </>
          )}
          {writeError && (
            <div>
              <p className="text-red-400 text-lg font-semibold mb-2">Deployment failed</p>
              <p className="text-sm text-slate-400 mb-6 break-all">{writeError.message.slice(0, 300)}</p>
              <button onClick={() => setStep("review")} className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
                Back to Review
              </button>
            </div>
          )}
        </div>
      )}

      {/* Success */}
      {step === "success" && (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-emerald-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2 text-white">Vault Deployed Successfully</h2>
          <p className="text-slate-300 mb-4">Your vault is live and registered in the VaultRegistry.</p>
          {deployedVaultAddress && (
            <p className="font-mono text-sm text-orange-400 mb-6 break-all">{deployedVaultAddress}</p>
          )}
          <p className="text-xs text-slate-500 font-mono mb-8 break-all">tx: {hash}</p>
          <div className="flex gap-3 justify-center">
            <button onClick={resetWizard} className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
              Deploy Another
            </button>
            <Link href="/registry" className="px-6 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-medium transition-colors">
              View Registry
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
