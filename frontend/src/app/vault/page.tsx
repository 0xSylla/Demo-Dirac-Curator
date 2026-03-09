"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  useAccount,
  useChainId,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { formatUnits, parseUnits } from "viem";
import {
  vaultAbi,
  mockTokenAbi,
  getContractAddresses,
  isSupportedChain,
} from "@/lib/contracts";
import { STRATEGY_TEMPLATES } from "@/lib/strategies";
import Link from "next/link";

function VaultContent() {
  const params = useSearchParams();
  const vaultAddress = params.get("address") as `0x${string}` | null;
  const { address } = useAccount();
  const chainId = useChainId();
  const supported = isSupportedChain(chainId);
  const { mockToken } = getContractAddresses(chainId);

  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");

  const {
    data: hash,
    writeContract,
    isPending,
    error: writeError,
  } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } =
    useWaitForTransactionReceipt({ hash });

  // Vault reads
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

  const { data: tradeCycleActive } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "tradeCycleActive",
    query: { enabled: !!vaultAddress, refetchInterval: 5000 },
  });

  const { data: curatorAddr } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "curator",
    query: { enabled: !!vaultAddress },
  });

  // User's share balance
  const { data: userShares } = useReadContract({
    address: vaultAddress!,
    abi: vaultAbi,
    functionName: "balanceOf",
    args: [address!],
    query: { enabled: !!vaultAddress && !!address, refetchInterval: 5000 },
  });

  // User's mUSDC balance
  const { data: userTokenBalance } = useReadContract({
    address: mockToken,
    abi: mockTokenAbi,
    functionName: "balanceOf",
    args: [address!],
    query: { enabled: !!address, refetchInterval: 5000 },
  });

  // Allowance
  const { data: allowance } = useReadContract({
    address: mockToken,
    abi: mockTokenAbi,
    functionName: "allowance",
    args: [address!, vaultAddress!],
    query: { enabled: !!address && !!vaultAddress, refetchInterval: 5000 },
  });

  const totalAssets = totalAssetsRaw
    ? formatUnits(totalAssetsRaw as bigint, 6)
    : "0";
  const totalDeployed = totalDeployedRaw
    ? formatUnits(totalDeployedRaw as bigint, 6)
    : "0";
  const shares = userShares ? formatUnits(userShares as bigint, 6) : "0";
  const tokenBal = userTokenBalance
    ? formatUnits(userTokenBalance as bigint, 6)
    : "0";
  const isCycleActive = tradeCycleActive as boolean | undefined;

  const strategyName = stratId
    ? STRATEGY_TEMPLATES.find((t) => t.id === Number(stratId))?.name ??
      `Strategy ${stratId}`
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

  function handleApprove() {
    if (!depositAmount || !vaultAddress) return;
    writeContract({
      address: mockToken,
      abi: mockTokenAbi,
      functionName: "approve",
      args: [vaultAddress, parseUnits(depositAmount, 6)],
    });
  }

  function handleDeposit() {
    if (!depositAmount || !vaultAddress || !address) return;
    writeContract({
      address: vaultAddress,
      abi: vaultAbi,
      functionName: "deposit",
      args: [parseUnits(depositAmount, 6), address],
    });
  }

  function handleWithdraw() {
    if (!withdrawAmount || !vaultAddress || !address) return;
    writeContract({
      address: vaultAddress,
      abi: vaultAbi,
      functionName: "withdraw",
      args: [parseUnits(withdrawAmount, 6), address, address],
    });
  }

  const depositParsed = depositAmount
    ? parseUnits(depositAmount, 6)
    : BigInt(0);
  const currentAllowance = (allowance as bigint) ?? BigInt(0);
  const needsApproval = depositParsed > currentAllowance;

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <Link
          href="/registry"
          className="text-slate-500 hover:text-white transition-colors text-sm"
        >
          Registry
        </Link>
        <span className="text-slate-600">/</span>
        <span className="text-orange-400 text-sm font-medium">Vault</span>
      </div>

      <h1 className="text-2xl font-bold text-white mb-1">{strategyName}</h1>
      <p className="text-xs font-mono text-slate-500 mb-2">{vaultAddress}</p>
      {curatorAddr && (
        <p className="text-xs text-slate-500 mb-6">
          Curator:{" "}
          <span className="font-mono text-slate-400">
            {(curatorAddr as string).slice(0, 6)}...
            {(curatorAddr as string).slice(-4)}
          </span>
        </p>
      )}

      {/* Trade cycle banner */}
      {isCycleActive && (
        <div className="mb-6 p-4 rounded-xl bg-amber-950/30 border border-amber-800/40">
          <p className="text-sm text-amber-300 font-medium">
            Trade cycle is active — deposits and withdrawals are temporarily
            blocked.
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Total Assets</p>
          <p className="text-lg font-semibold text-white">
            {totalAssets}{" "}
            <span className="text-slate-500 text-sm">mUSDC</span>
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Deployed</p>
          <p className="text-lg font-semibold text-orange-400">
            {totalDeployed}{" "}
            <span className="text-slate-500 text-sm">mUSDC</span>
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Your Shares</p>
          <p className="text-lg font-semibold text-white">{shares}</p>
        </div>
      </div>

      {/* Deposit */}
      <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-700 mb-4">
        <h3 className="text-sm font-medium text-slate-300 mb-3">Deposit</h3>
        <p className="text-xs text-slate-500 mb-3">
          Your mUSDC balance: {tokenBal}
        </p>
        <div className="flex gap-3">
          <input
            type="number"
            placeholder="Amount (mUSDC)"
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
            disabled={isCycleActive === true}
            className="flex-1 bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-white focus:border-orange-500 focus:outline-none disabled:opacity-50"
          />
          {needsApproval && depositAmount ? (
            <button
              onClick={handleApprove}
              disabled={isPending || isConfirming || isCycleActive === true}
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-medium transition-colors"
            >
              {isPending || isConfirming ? "Processing..." : "Approve"}
            </button>
          ) : (
            <button
              onClick={handleDeposit}
              disabled={
                isPending ||
                isConfirming ||
                !depositAmount ||
                isCycleActive === true
              }
              className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-medium transition-colors"
            >
              {isPending || isConfirming ? "Processing..." : "Deposit"}
            </button>
          )}
        </div>
      </div>

      {/* Withdraw */}
      <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-700 mb-6">
        <h3 className="text-sm font-medium text-slate-300 mb-3">Withdraw</h3>
        <div className="flex gap-3">
          <input
            type="number"
            placeholder="Amount (mUSDC)"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            disabled={isCycleActive === true}
            className="flex-1 bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-white focus:border-orange-500 focus:outline-none disabled:opacity-50"
          />
          <button
            onClick={handleWithdraw}
            disabled={
              isPending ||
              isConfirming ||
              !withdrawAmount ||
              isCycleActive === true
            }
            className="px-6 py-2.5 bg-red-600 hover:bg-red-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-medium transition-colors"
          >
            {isPending || isConfirming ? "Processing..." : "Withdraw"}
          </button>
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

export default function VaultPage() {
  return (
    <Suspense
      fallback={
        <div className="text-center py-20 text-slate-500">Loading...</div>
      }
    >
      <VaultContent />
    </Suspense>
  );
}
