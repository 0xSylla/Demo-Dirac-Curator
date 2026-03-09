import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import ConnectButton from "@/components/ConnectButton";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dirac Curator Framework",
  description: "No-code vault deployment for DeFi strategy curators",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#0b0f1a] text-gray-100 min-h-screen`}
      >
        <Providers>
          <nav className="border-b border-slate-800/70 bg-[#0d1221] px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-8">
              <Link href="/" className="text-xl font-bold tracking-tight text-orange-400">
                Dirac Finance
              </Link>
              <div className="flex gap-4 text-sm text-slate-400">
                <Link href="/" className="hover:text-white transition-colors">
                  Deploy Vault
                </Link>
                <Link href="/registry" className="hover:text-white transition-colors">
                  Registry
                </Link>
              </div>
            </div>
            <ConnectButton />
          </nav>
          <main className="max-w-4xl mx-auto px-6 py-10">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
