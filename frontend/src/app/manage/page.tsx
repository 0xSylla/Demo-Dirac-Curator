"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  useAccount,
  useChainId,
  useReadContract,
  useReadContracts,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { formatUnits, parseUnits } from "viem";
import { vaultAbi, mockTokenAbi, getContractAddresses, isSupportedChain } from "@/lib/contracts";
import { STRATEGY_TEMPLATES } from "@/lib/strategies";
import Link from "next/link";

function ManageContent() {
  const params = useSearchParams();
  const vaultAddress = params.get("vault") as `0x${string}` | null;
  const { address } = useAccount();
  const chainId = useChainId();
  const supported = isSupportedChain(chainId);
  const { mockToken } = getContractAddresses(chainId);

  const [openAmount, setOpenAmount] = useState("");
  const [selectedPosition, setSelectedPosition] = useState<string>("");

  // Write hooks
  const { data: hash, writeContract, isPending, error: writeError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  // Trade cycle state
  const { data: tradeCycleActive } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "tradeCycleActive",
    query: { enabled: !!vaultAddress, refetchInterval: 5000 },
  });

  const isCycleActive = tradeCycleActive as boolean | undefined;

  // Read vault data
  const { data: curatorAddr } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "curator",
    query: { enabled: !!vaultAddress },
  });

  const { data: stratId } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "strategyId",
    query: { enabled: !!vaultAddress },
  });

  const { data: totalAssetsRaw } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "totalAssets",
    query: { enabled: !!vaultAddress, refetchInterval: 5000 },
  });

  const { data: totalDeployedRaw } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "totalDeployed",
    query: { enabled: !!vaultAddress, refetchInterval: 5000 },
  });

  const { data: activeIds } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "getActivePositionIds",
    query: { enabled: !!vaultAddress, refetchInterval: 5000 },
  });

  const positionIds = (activeIds as bigint[] | undefined) ?? [];

  const { data: positionDetails } = useReadContracts({
    contracts: positionIds.map((id) => ({
      address: vaultAddress!,
      abi: vaultAbi,
      functionName: "positions" as const,
      args: [id],
    })),
    query: { enabled: positionIds.length > 0, refetchInterval: 5000 },
  });

  // Token balance of vault (idle)
  const { data: vaultTokenBalance } = useReadContract({
    address: mockToken,
    abi: mockTokenAbi,
    functionName: "balanceOf",
    args: [vaultAddress!],
    query: { enabled: !!vaultAddress, refetchInterval: 5000 },
  });

  const totalAssets = totalAssetsRaw ? formatUnits(totalAssetsRaw as bigint, 6) : "0";
  const totalDeployed = totalDeployedRaw ? formatUnits(totalDeployedRaw as bigint, 6) : "0";
  const idleFunds = vaultTokenBalance ? formatUnits(vaultTokenBalance as bigint, 6) : "0";

  const isCurator =
    address && curatorAddr && (curatorAddr as string).toLowerCase() === address.toLowerCase();

  const strategyName = stratId
    ? STRATEGY_TEMPLATES.find((t) => t.id === Number(stratId))?.name ?? `Strategy ${stratId}`
    : "Loading...";

  if (!vaultAddress) {
    return (
      <div className="text-center py-20 text-slate-400">
        No vault address provided.{" "}
        <Link href="/registry" className="text-orange-400 underline">
          Go to Registry
        </Link>
      </div>
    );
  }

  if (!supported) {
    return (
      <div className="text-center py-20 text-slate-400">
        Switch to a supported network.
      </div>
    );
  }

  if (!isCurator) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-bold text-white mb-2">Not Authorized</h2>
        <p className="text-slate-400">Only the curator of this vault can manage positions.</p>
        <p className="text-xs font-mono text-slate-600 mt-4">Curator: {curatorAddr as string}</p>
      </div>
    );
  }

  function handleStartCycle() {
    if (!vaultAddress) return;
    writeContract({
      address: vaultAddress,
      abi: vaultAbi,
      functionName: "startTradeCycle",
    });
  }

  function handleEndCycle() {
    if (!vaultAddress) return;
    writeContract({
      address: vaultAddress,
      abi: vaultAbi,
      functionName: "endTradeCycle",
    });
  }

  function handleMint() {
    if (!address) return;
    writeContract({
      address: mockToken,
      abi: mockTokenAbi,
      functionName: "mint",
      args: [address, parseUnits("10000", 6)],
    });
  }

  function handleOpen() {
    if (!openAmount || !vaultAddress) return;
    writeContract({
      address: vaultAddress,
      abi: vaultAbi,
      functionName: "openPosition",
      args: [parseUnits(openAmount, 6)],
    });
  }

  function handleClose(posId: bigint) {
    if (!vaultAddress) return;
    writeContract({
      address: vaultAddress,
      abi: vaultAbi,
      functionName: "closePosition",
      args: [posId],
    });
  }

  function handleRebalance(posId: bigint) {
    if (!vaultAddress) return;
    writeContract({
      address: vaultAddress,
      abi: vaultAbi,
      functionName: "rebalancePosition",
      args: [posId],
    });
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <Link href="/registry" className="text-slate-500 hover:text-white transition-colors text-sm">
          Registry
        </Link>
        <span className="text-slate-600">/</span>
        <span className="text-orange-400 text-sm font-medium">Manage</span>
      </div>

      <h1 className="text-2xl font-bold text-white mb-1">{strategyName}</h1>
      <p className="text-xs font-mono text-slate-500 mb-8">{vaultAddress}</p>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Total Assets</p>
          <p className="text-lg font-semibold text-white">{totalAssets} <span className="text-slate-500 text-sm">mUSDC</span></p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Deployed</p>
          <p className="text-lg font-semibold text-orange-400">{totalDeployed} <span className="text-slate-500 text-sm">mUSDC</span></p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Idle</p>
          <p className="text-lg font-semibold text-white">{idleFunds} <span className="text-slate-500 text-sm">mUSDC</span></p>
        </div>
      </div>

      {/* Faucet */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700 mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-slate-300">Faucet</h3>
          <p className="text-xs text-slate-500">Mint 10,000 mUSDC to your wallet for testing.</p>
        </div>
        <button
          onClick={handleMint}
          disabled={isPending || isConfirming}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {isPending || isConfirming ? "Processing..." : "Mint 10k mUSDC"}
        </button>
      </div>

      {/* Trade Cycle Control */}
      <div className={`p-5 rounded-xl border mb-6 ${
        isCycleActive
          ? "bg-amber-950/20 border-amber-800/40"
          : "bg-slate-900/60 border-slate-700"
      }`}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-slate-300">Trade Cycle</h3>
            <p className="text-xs text-slate-500 mt-1">
              {isCycleActive
                ? "Cycle is ACTIVE — deposits/withdrawals are blocked. You can manage positions."
                : "Start a trade cycle to open, close, or rebalance positions."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
              isCycleActive
                ? "bg-amber-900/50 text-amber-300"
                : "bg-slate-700 text-slate-400"
            }`}>
              {isCycleActive ? "Active" : "Inactive"}
            </span>
            {isCycleActive ? (
              <button
                onClick={handleEndCycle}
                disabled={isPending || isConfirming || positionIds.length > 0}
                title={positionIds.length > 0 ? "Close all positions first" : ""}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg text-sm font-medium transition-colors"
              >
                End Cycle
              </button>
            ) : (
              <button
                onClick={handleStartCycle}
                disabled={isPending || isConfirming}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Start Cycle
              </button>
            )}
          </div>
        </div>
        {isCycleActive && positionIds.length > 0 && (
          <p className="text-xs text-amber-400 mt-2">
            Close all {positionIds.length} position{positionIds.length > 1 ? "s" : ""} before ending the cycle.
          </p>
        )}
      </div>

      {/* Open Position */}
      <div className={`p-5 rounded-xl border mb-6 ${
        isCycleActive
          ? "bg-slate-900/60 border-slate-700"
          : "bg-slate-900/30 border-slate-800 opacity-60"
      }`}>
        <h3 className="text-sm font-medium text-slate-300 mb-3">Open Position</h3>
        <div className="flex gap-3">
          <input
            type="number"
            placeholder="Amount (mUSDC)"
            value={openAmount}
            onChange={(e) => setOpenAmount(e.target.value)}
            className="flex-1 bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-white focus:border-orange-500 focus:outline-none"
          />
          <button
            onClick={handleOpen}
            disabled={isPending || isConfirming || !openAmount || !isCycleActive}
            className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-medium transition-colors"
          >
            {isPending || isConfirming ? "Processing..." : "Open"}
          </button>
        </div>
        <p className="text-xs text-slate-500 mt-2">Sends funds from vault idle balance to the MockStrategy.</p>
      </div>

      {/* Active Positions */}
      <div className="mb-6">
        <h3 className="text-sm font-medium text-slate-300 mb-3">
          Active Positions ({positionIds.length})
        </h3>

        {positionIds.length === 0 && (
          <p className="text-slate-500 text-sm py-4">No active positions.</p>
        )}

        <div className="space-y-3">
          {positionIds.map((posId, i) => {
            const detail = positionDetails?.[i]?.result as
              | [bigint, boolean, bigint]
              | undefined;
            const allocation = detail ? formatUnits(detail[0], 6) : "...";
            const openedAt = detail
              ? new Date(Number(detail[2]) * 1000).toLocaleString()
              : "...";

            return (
              <div
                key={posId.toString()}
                className="p-4 rounded-xl bg-slate-900/60 border border-slate-700 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm text-white font-medium">
                    Position #{posId.toString()}
                  </p>
                  <p className="text-xs text-slate-500">
                    {allocation} mUSDC &middot; Opened {openedAt}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRebalance(posId)}
                    disabled={isPending || isConfirming}
                    className="px-3 py-1.5 text-sm bg-amber-700 hover:bg-amber-600 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg transition-colors"
                  >
                    Rebalance
                  </button>
                  <button
                    onClick={() => handleClose(posId)}
                    disabled={isPending || isConfirming}
                    className="px-3 py-1.5 text-sm bg-red-700 hover:bg-red-600 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TX Feedback */}
      {(isPending || isConfirming) && (
        <div className="p-4 rounded-xl bg-orange-950/30 border border-orange-800/40 text-sm text-orange-300">
          {isPending ? "Confirm in wallet..." : "Transaction confirming..."}
        </div>
      )}
      {isSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/40 text-sm text-emerald-300">
          Transaction confirmed! Data will refresh automatically.
        </div>
      )}
      {writeError && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-800/40 text-sm text-red-300 break-all">
          {writeError.message.slice(0, 300)}
        </div>
      )}
    </div>
  );
}

export default function ManagePage() {
  return (
    <Suspense
      fallback={
        <div className="text-center py-20 text-slate-500">Loading...</div>
      }
    >
      <ManageContent />
    </Suspense>
  );
}
