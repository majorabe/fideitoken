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
    <div className="min-h-screen bg-background text-foreground">
      {/* Navigation */}
      <nav className="bg-white border-b border-secondary shadow-primary-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-800 to-primary-600 rounded-custom flex items-center justify-center">
              <span className="text-white font-poppins font-bold">FT</span>
            </div>
            <span className="text-xl font-poppins font-bold text-foreground">FideiToken</span>
          </div>
          <div>
            {!user.isConnected ? (
              <button
                onClick={connectWallet}
                className="btn-primary text-sm"
              >
                Connect Wallet
              </button>
            ) : (
              <button
                onClick={disconnectWallet}
                className="btn-secondary text-sm"
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <div className="mb-16">
          <h1 className="text-4xl md:text-5xl font-poppins font-bold mb-4 text-foreground">
            Welcome to <span className="bg-gradient-to-r from-primary-800 to-primary-600 bg-clip-text text-transparent">FideiToken</span>
          </h1>
          <p className="text-lg text-primary-500 font-dm-sans max-w-2xl">
            Manage token distributions, vesting schedules, and investment classes with our secure,
            compliant ERC-3643 platform.
          </p>
        </div>

        {/* Status Section */}
        {user.isConnected && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {/* Account Card */}
            <div className="card-clean">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary-100 rounded-custom flex items-center justify-center">
                  <span className="text-primary-800 text-lg">👤</span>
                </div>
                <h3 className="font-poppins font-bold text-foreground">Account</h3>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-primary-500 mb-1">Address</p>
                  <p className="font-mono text-sm font-semibold text-foreground">{formatAddress(user.address!)}</p>
                </div>
                <div>
                  <p className="text-sm text-primary-500 mb-1">Balance (ETH)</p>
                  <p className="text-2xl font-bold text-primary-800">{formatBalance(user.balance)}</p>
                </div>
              </div>
            </div>

            {/* Network Card */}
            <div className="card-clean">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary-100 rounded-custom flex items-center justify-center">
                  <span className="text-primary-800 text-lg">🌐</span>
                </div>
                <h3 className="font-poppins font-bold text-foreground">Network</h3>
              </div>
              <div className="space-y-3">
                {user.chainId === 31337 ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-sm font-semibold text-foreground">Anvil Local</span>
                    </div>
                    <p className="text-xs text-primary-500">Chain ID: 31337</p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                      <span className="text-sm font-semibold text-foreground">Chain {user.chainId}</span>
                    </div>
                    <button
                      onClick={addAnvilNetwork}
                      className="btn-secondary w-full text-xs mt-2"
                    >
                      Add Anvil Network
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Status Card */}
            <div className="card-clean">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary-100 rounded-custom flex items-center justify-center">
                  <span className="text-primary-800 text-lg">✓</span>
                </div>
                <h3 className="font-poppins font-bold text-foreground">Status</h3>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <span className="text-sm text-foreground">Connected</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <span className="text-sm text-foreground">Provider Active</span>
                </div>
                {contracts && (
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span className="text-sm text-foreground">Contracts Loaded</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Not Connected State */}
        {!user.isConnected && (
          <div className="card-clean text-center py-16 mb-12">
            <div className="text-5xl mb-4">🔐</div>
            <h2 className="text-2xl font-poppins font-bold mb-3 text-foreground">Connect Your Wallet</h2>
            <p className="text-primary-500 mb-6 max-w-md mx-auto">
              Connect MetaMask to access the full features of FideiToken and interact with your distributions and vesting schedules.
            </p>
            <button onClick={connectWallet} className="btn-primary">
              Connect MetaMask
            </button>
          </div>
        )}

        {/* Contracts Section */}
        {contracts && (
          <div className="mb-12">
            <h2 className="text-2xl font-poppins font-bold mb-6 text-foreground">Deployed Contracts</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(contracts).map(([name, address]) => (
                <div key={name} className="card-clean">
                  <p className="text-xs uppercase text-primary-600 font-semibold mb-2 font-poppins">
                    {name.replace(/([A-Z])/g, " $1").trim()}
                  </p>
                  <p className="font-mono text-sm text-primary-800 break-all">{address}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Features Grid */}
        <div className="mb-12">
          <h2 className="text-2xl font-poppins font-bold mb-6 text-foreground">Platform Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <FeatureCard
              title="Distribution Manager"
              description="Create and manage token distributions"
              icon="📊"
              enabled={user.isConnected}
            />
            <FeatureCard
              title="Vesting Schedule"
              description="Track token vesting progress"
              icon="⏳"
              enabled={user.isConnected}
            />
            <FeatureCard
              title="Investment Classes"
              description="Manage asset classifications"
              icon="🏦"
              enabled={user.isConnected}
            />
            <FeatureCard
              title="Investor Claims"
              description="Process distribution claims"
              icon="💰"
              enabled={user.isConnected}
            />
          </div>
        </div>

        {/* Information Section */}
        <div className="card-clean border-l-4 border-l-primary-800 bg-primary-50">
          <h3 className="font-poppins font-bold text-foreground mb-3">About ERC-3643</h3>
          <p className="text-sm text-primary-700 mb-3">
            FideiToken implements the ERC-3643 security token standard, providing a compliant and secure
            platform for managing tokenized assets with built-in compliance controls.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="font-semibold text-foreground">4-Layer</p>
              <p className="text-primary-600">Architecture</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Compliance</p>
              <p className="text-primary-600">Controls</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Pro-Rata</p>
              <p className="text-primary-600">Distribution</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Multiple</p>
              <p className="text-primary-600">Vesting Types</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-secondary mt-16 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center text-sm text-primary-500">
          <p>FideiToken © 2024 | ERC-3643 Security Token Platform</p>
          <p className="mt-2 text-xs text-primary-400">Connected to Anvil Local Network (31337)</p>
        </div>
      </footer>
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
  enabled: boolean;
}

function FeatureCard({ title, description, icon, enabled }: FeatureCardProps) {
  return (
    <div className={`card-clean text-center ${!enabled && "opacity-50"}`}>
      <div className="text-4xl mb-3">{icon}</div>
      <h3 className="font-poppins font-bold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-primary-500 mb-3">{description}</p>
      {!enabled && (
        <p className="text-xs text-primary-600 font-semibold">Connect wallet to enable</p>
      )}
    </div>
  );
}
