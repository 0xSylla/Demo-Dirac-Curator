"use client";

import { useAccount, useChainId, useReadContract, useReadContracts } from "wagmi";
import {
  getContractAddresses,
  isSupportedChain,
  vaultRegistryAbi,
  vaultAbi,
} from "@/lib/contracts";
import { STRATEGY_TEMPLATES } from "@/lib/strategies";
import Link from "next/link";

function strategyName(id: number): string {
  return STRATEGY_TEMPLATES.find((t) => t.id === id)?.name ?? `Strategy ${id}`;
}

function formatAddr(addr: string): string {
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

function formatTs(ts: bigint): string {
  return new Date(Number(ts) * 1000).toLocaleString();
}

export default function RegistryPage() {
  const { address } = useAccount();
  const chainId = useChainId();
  const { registry } = getContractAddresses(chainId);
  const supported = isSupportedChain(chainId);

  const { data: allVaults, isLoading } = useReadContract({
    address: registry,
    abi: vaultRegistryAbi,
    functionName: "getAllVaults",
    query: { enabled: supported },
  });

  const vaultAddresses = (allVaults as `0x${string}`[] | undefined) ?? [];

  const { data: records } = useReadContracts({
    contracts: vaultAddresses.map((addr) => ({
      address: registry,
      abi: vaultRegistryAbi,
      functionName: "getVaultRecord" as const,
      args: [addr],
    })),
  });

  const { data: infraResults } = useReadContracts({
    contracts: vaultAddresses.map((addr) => ({
      address: addr,
      abi: vaultAbi,
      functionName: "getInfraParams" as const,
    })),
  });

  const myVaults = address
    ? vaultAddresses.filter((_, i) => {
        const rec = records?.[i]?.result as { curatorAddress: string } | undefined;
        return rec?.curatorAddress?.toLowerCase() === address.toLowerCase();
      })
    : [];

  if (!supported) {
    return (
      <div className="text-center py-20">
        <h1 className="text-2xl font-bold mb-4 text-white">Unsupported Network</h1>
        <p className="text-slate-400">
          Switch to <strong className="text-orange-400">Arbitrum</strong>,{" "}
          <strong className="text-orange-400">Base</strong>, or{" "}
          <strong className="text-orange-400">Berachain</strong> to view the registry.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2 text-white">Vault Registry</h1>
      <p className="text-slate-400 mb-8">
        All vaults deployed on the current network through the Dirac Curator Framework.
      </p>

      {address && myVaults.length > 0 && (
        <div className="mb-8 p-4 rounded-xl bg-orange-950/30 border border-orange-800/40">
          <p className="text-sm text-orange-300">
            You have deployed <strong>{myVaults.length}</strong> vault{myVaults.length > 1 ? "s" : ""} on this network.
          </p>
        </div>
      )}

      {isLoading && (
        <div className="text-center py-16 text-slate-400">
          <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
          Loading vaults...
        </div>
      )}

      {!isLoading && vaultAddresses.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          No vaults deployed on this network yet.
        </div>
      )}

      {!isLoading && vaultAddresses.length > 0 && (
        <div className="space-y-4">
          {vaultAddresses.map((vaultAddr, i) => {
            const rec = records?.[i]?.result as
              | {
                  vaultAddress: string;
                  curatorAddress: string;
                  strategyId: number;
                  deploymentTimestamp: bigint;
                }
              | undefined;

            const infraData = infraResults?.[i]?.result as
              | {
                  chain: string;
                  collateralAsset: string;
                  borrowAsset: string;
                  perpUnderlying: string;
                  oracleSource: string;
                }
              | undefined;

            const isOwn = address && rec?.curatorAddress?.toLowerCase() === address.toLowerCase();

            return (
              <div
                key={vaultAddr}
                className={`p-5 rounded-xl border ${
                  isOwn ? "border-orange-700 bg-orange-950/20" : "border-slate-700 bg-slate-900/50"
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-white">
                      {rec ? strategyName(Number(rec.strategyId)) : "Loading..."}
                    </h3>
                    <p className="text-xs font-mono text-slate-500 mt-1">{vaultAddr}</p>
                  </div>
                  {isOwn && (
                    <span className="text-xs px-2.5 py-1 rounded-full bg-orange-900/50 text-orange-300 font-medium">
                      Your Vault
                    </span>
                  )}
                </div>

                {rec && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <span className="text-slate-500 text-xs">Curator</span>
                      <p className="font-mono text-slate-200">{formatAddr(rec.curatorAddress)}</p>
                    </div>
                    <div>
                      <span className="text-slate-500 text-xs">Deployed</span>
                      <p className="text-slate-200">{formatTs(rec.deploymentTimestamp)}</p>
                    </div>
                    {infraData && (
                      <>
                        <div>
                          <span className="text-slate-500 text-xs">Chain</span>
                          <p className="text-slate-200">{infraData.chain}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-xs">Collateral / Borrow</span>
                          <p className="text-slate-200">
                            {infraData.collateralAsset} / {infraData.borrowAsset}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-slate-700/50 flex gap-3">
                  <Link
                    href={`/vault?address=${vaultAddr}`}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg font-medium transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Deposit
                  </Link>
                  {isOwn && (
                    <Link
                      href={`/manage?vault=${vaultAddr}`}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm rounded-lg font-medium transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Manage
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
