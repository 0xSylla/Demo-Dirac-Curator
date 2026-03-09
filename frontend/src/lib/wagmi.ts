import { http, createConfig } from "wagmi";
import { arbitrum, base } from "wagmi/chains";
import { injected } from "wagmi/connectors";
import { type Chain } from "viem";

export const berachain: Chain = {
  id: 80094,
  name: "Berachain",
  nativeCurrency: { name: "BERA", symbol: "BERA", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.berachain.com"] },
  },
  blockExplorers: {
    default: { name: "Berascan", url: "https://berascan.com" },
  },
};

export const SUPPORTED_CHAINS = [arbitrum, base, berachain] as const;
export const SUPPORTED_CHAIN_IDS = [arbitrum.id, base.id, berachain.id] as const;

export const config = createConfig({
  chains: [arbitrum, base, berachain],
  connectors: [injected()],
  transports: {
    [arbitrum.id]: http(process.env.NEXT_PUBLIC_ARBITRUM_RPC || undefined),
    [base.id]: http(process.env.NEXT_PUBLIC_BASE_RPC || undefined),
    [berachain.id]: http("https://rpc.berachain.com"),
  },
  ssr: true,
});
