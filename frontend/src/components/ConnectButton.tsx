"use client";

import { useAccount, useConnect, useDisconnect, useSwitchChain, useChainId, useWriteContract } from "wagmi";
import { parseUnits } from "viem";
import { SUPPORTED_CHAINS } from "@/lib/wagmi";
import { isSupportedChain, getContractAddresses, mockTokenAbi } from "@/lib/contracts";

export default function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const chainId = useChainId();

  const { writeContract, isPending: isMinting } = useWriteContract();
  const { mockToken } = getContractAddresses(chainId);
  const currentChain = SUPPORTED_CHAINS.find((c) => c.id === chainId);
  const onSupportedChain = isSupportedChain(chainId);

  function handleFaucet() {
    if (!address) return;
    writeContract({
      address: mockToken,
      abi: mockTokenAbi,
      functionName: "mint",
      args: [address, parseUnits("10000", 6)],
    });
  }

  if (isConnected) {
    return (
      <div className="flex items-center gap-3">
        {/* Chain switcher */}
        <select
          value={chainId}
          onChange={(e) => switchChain({ chainId: Number(e.target.value) })}
          className={`text-sm px-3 py-1.5 rounded-lg border transition-colors bg-slate-900 text-white ${
            onSupportedChain ? "border-slate-600" : "border-red-500"
          }`}
        >
          {!onSupportedChain && (
            <option value={chainId} disabled>
              Unsupported Network
            </option>
          )}
          {SUPPORTED_CHAINS.map((chain) => (
            <option key={chain.id} value={chain.id}>
              {chain.name}
            </option>
          ))}
        </select>

        {onSupportedChain && (
          <button
            onClick={handleFaucet}
            disabled={isMinting}
            className="px-3 py-1.5 text-sm bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg transition-colors"
          >
            {isMinting ? "Minting..." : "Faucet"}
          </button>
        )}

        <span className="text-sm font-mono text-slate-300">
          {address?.slice(0, 6)}...{address?.slice(-4)}
        </span>
        <button
          onClick={() => disconnect()}
          className="px-3 py-1.5 text-sm bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => connect({ connector: connectors[0] })}
      className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-medium transition-colors"
    >
      Connect Wallet
    </button>
  );
}
