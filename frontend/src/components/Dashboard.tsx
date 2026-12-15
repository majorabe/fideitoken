/**
 * @title Dashboard Component
 * @dev Main dashboard showing wallet status, balances, and contract overview
 */

"use client";

import { useEffect, useState } from "react";
import { useWeb3 } from "@/hooks/useWeb3";
import { formatAddress, formatBalance } from "@/utils/formatting";

export function Dashboard() {
  const { user, provider, signer, contracts, connectWallet, disconnectWallet, addAnvilNetwork } = useWeb3();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false);
  }, [contracts]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
      {/* Header */}
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-12">
          <h1 className="text-4xl font-bold">FideiToken Dashboard</h1>
          <div className="flex gap-4">
            {!user.isConnected ? (
              <button
                onClick={connectWallet}
                className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-semibold transition"
              >
                Connect Wallet
              </button>
            ) : (
              <button
                onClick={disconnectWallet}
                className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg font-semibold transition"
              >
                Disconnect
              </button>
            )}
          </div>
        </div>

        {/* Connection Status Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {/* Account Card */}
          <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4 text-blue-400">Account</h2>
            {user.isConnected ? (
              <div className="space-y-3">
                <div>
                  <p className="text-slate-400 text-sm">Address</p>
                  <p className="font-mono text-lg">{formatAddress(user.address!)}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Balance (ETH)</p>
                  <p className="text-2xl font-bold text-green-400">{formatBalance(user.balance)}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Network</p>
                  <p className="text-lg">
                    {user.chainId === 31337 ? (
                      <span className="text-green-400">✓ Anvil Local (31337)</span>
                    ) : (
                      <span className="text-yellow-400">Chain ID: {user.chainId}</span>
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-slate-400">
                <p className="mb-4">Not connected to wallet</p>
                <button
                  onClick={connectWallet}
                  className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded font-semibold w-full transition"
                >
                  Connect MetaMask
                </button>
              </div>
            )}
          </div>

          {/* Network Card */}
          <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4 text-blue-400">Network Setup</h2>
            {user.chainId !== 31337 && user.isConnected ? (
              <div className="space-y-3">
                <p className="text-slate-300 text-sm">Currently on wrong network</p>
                <button
                  onClick={addAnvilNetwork}
                  className="bg-yellow-600 hover:bg-yellow-700 px-4 py-2 rounded font-semibold w-full transition"
                >
                  Add Anvil Network to MetaMask
                </button>
              </div>
            ) : (
              <div className="space-y-2 text-sm text-slate-300">
                <p>✓ Anvil Local Network Active</p>
                <p className="text-slate-400">RPC: http://localhost:8545</p>
                <p className="text-slate-400">Chain ID: 31337</p>
              </div>
            )}
          </div>
        </div>

        {/* Contracts Section */}
        <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6 mb-12">
          <h2 className="text-xl font-semibold mb-6 text-blue-400">Deployed Contracts</h2>
          {contracts ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(contracts).map(([name, address]) => (
                <div key={name} className="bg-slate-800 rounded p-4 border border-slate-600">
                  <p className="text-slate-400 text-sm capitalize mb-1">
                    {name.replace(/([A-Z])/g, " $1").trim()}
                  </p>
                  <p className="font-mono text-sm text-green-400">{address}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-slate-400">
              <p className="mb-4">Loading contracts...</p>
              <div className="animate-pulse">
                <div className="h-12 bg-slate-600 rounded mb-3"></div>
                <div className="h-12 bg-slate-600 rounded mb-3"></div>
              </div>
            </div>
          )}
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FeatureCard
            title="Distribution Manager"
            description="Create and manage token distributions with pro-rata calculations"
            icon="📊"
            href="/distributions"
            enabled={user.isConnected}
          />
          <FeatureCard
            title="Vesting Schedule"
            description="View and manage token vesting schedules"
            icon="⏳"
            href="/vesting"
            enabled={user.isConnected}
          />
          <FeatureCard
            title="Investment Classes"
            description="Explore Senior, Junior, and Agro investment classes"
            icon="🏦"
            href="/classes"
            enabled={user.isConnected}
          />
          <FeatureCard
            title="Treasury"
            description="View and manage treasury balances and holdings"
            icon="💰"
            href="/treasury"
            enabled={user.isConnected}
          />
        </div>

        {/* Help Section */}
        <div className="mt-12 bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4 text-blue-400">Getting Started</h3>
          <ol className="space-y-2 text-slate-300 text-sm">
            <li>1. Install MetaMask browser extension</li>
            <li>2. Click "Connect Wallet" button above</li>
            <li>3. If needed, click "Add Anvil Network" to add the local network</li>
            <li>4. Navigate to any feature to interact with contracts</li>
            <li>5. Make sure Anvil is running: <code className="bg-slate-800 px-2 py-1 rounded font-mono">anvil --host 0.0.0.0</code></li>
          </ol>
        </div>
      </div>
    </div>
  );
}

/**
 * Feature Card Component
 */
interface FeatureCardProps {
  title: string;
  description: string;
  icon: string;
  href: string;
  enabled: boolean;
}

function FeatureCard({ title, description, icon, href, enabled }: FeatureCardProps) {
  return (
    <a
      href={enabled ? href : "#"}
      className={`bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6 transition ${
        enabled
          ? "hover:border-blue-400 hover:bg-slate-700 cursor-pointer"
          : "opacity-50 cursor-not-allowed"
      }`}
    >
      <div className="text-4xl mb-3">{icon}</div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-slate-400 text-sm">{description}</p>
      {!enabled && <p className="text-yellow-500 text-xs mt-3">Connect wallet to enable</p>}
    </a>
  );
}
