/**
 * @title Distribution Claims Component
 * @dev Interface for investors to view and claim token distributions
 */

"use client";

import { useEffect, useState } from "react";
import { useWeb3 } from "@/hooks/useWeb3";
import { formatBalance, formatUSDC, formatDate } from "@/utils/formatting";
import { DistributionInfo } from "@/types/contracts";

export function DistributionClaims() {
  const { user, provider, signer, contracts } = useWeb3();
  const [distributions, setDistributions] = useState<DistributionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<BigInt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!provider || !user.isConnected || !contracts) {
      setLoading(false);
      return;
    }

    loadDistributions();
  }, [provider, user.isConnected, contracts, user.address]);

  const loadDistributions = async () => {
    try {
      setLoading(true);
      setError(null);

      // This would fetch from the DistributionManager contract
      // For now, we'll show the UI structure
      // In production, you'd call: distributionManager.getDistributions()

      setDistributions([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load distributions");
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async (distributionId: BigInt) => {
    if (!signer || !contracts) return;

    try {
      setClaimingId(distributionId);
      setError(null);

      // Here you would call: distributionManager.claimDistribution(distributionId)
      // This is a placeholder for the actual implementation

      console.log(`Claiming distribution ${distributionId}`);

      // Reload distributions after claiming
      await loadDistributions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to claim distribution");
    } finally {
      setClaimingId(null);
    }
  };

  if (!user.isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-8 text-center">
            <h1 className="text-3xl font-bold mb-4">Distribution Claims</h1>
            <p className="text-slate-300 mb-6">Please connect your wallet to view and claim distributions</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Token Distributions</h1>
          <p className="text-slate-400">View and claim your pro-rata share of token distributions</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/50 border border-red-700 rounded-lg p-4 mb-6 text-red-200">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6 animate-pulse">
                <div className="h-6 bg-slate-600 rounded mb-4 w-1/3"></div>
                <div className="h-4 bg-slate-600 rounded mb-2 w-2/3"></div>
                <div className="h-4 bg-slate-600 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : distributions.length === 0 ? (
          <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-8 text-center">
            <p className="text-slate-400">No active distributions yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {distributions.map((dist) => (
              <div
                key={dist.id.toString()}
                className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6 hover:border-blue-400 transition"
              >
                {/* Distribution Header */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold">{dist.name}</h3>
                    <p className="text-slate-400 text-sm">Distribution #{dist.id.toString()}</p>
                  </div>
                  <div className={`px-3 py-1 rounded text-sm font-semibold ${getStatusColor(dist.status)}`}>
                    {dist.status}
                  </div>
                </div>

                {/* Distribution Details Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div>
                    <p className="text-slate-400 text-sm">Total Amount</p>
                    <p className="text-lg font-semibold">{formatUSDC(dist.totalAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Distributed</p>
                    <p className="text-lg font-semibold">{formatUSDC(dist.distributedAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Your Claim</p>
                    <p className="text-lg font-semibold text-green-400">{formatUSDC(dist.userClaimAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Status</p>
                    <p className={`text-lg font-semibold ${dist.hasClaimedUser ? "text-green-400" : "text-yellow-400"}`}>
                      {dist.hasClaimedUser ? "✓ Claimed" : "Unclaimed"}
                    </p>
                  </div>
                </div>

                {/* Claim Period */}
                <div className="bg-slate-800 rounded p-4 mb-6">
                  <p className="text-slate-400 text-sm mb-2">Claim Period</p>
                  <p className="text-sm">
                    From {formatDate(BigInt(dist.claimStartTime.getTime() / 1000))} to{" "}
                    {formatDate(BigInt(dist.claimEndTime.getTime() / 1000))}
                  </p>
                </div>

                {/* Claim Button */}
                {!dist.hasClaimedUser && dist.status === "ACTIVE" && dist.userClaimAmount > 0n && (
                  <button
                    onClick={() => handleClaim(dist.id)}
                    disabled={claimingId === dist.id}
                    className={`w-full py-3 rounded font-semibold transition ${
                      claimingId === dist.id
                        ? "bg-slate-600 text-slate-400 cursor-not-allowed"
                        : "bg-green-600 hover:bg-green-700 text-white"
                    }`}
                  >
                    {claimingId === dist.id ? "Processing..." : "Claim Distribution"}
                  </button>
                )}

                {dist.hasClaimedUser && (
                  <div className="w-full py-3 rounded font-semibold text-center bg-green-600/20 text-green-400 border border-green-600">
                    Already Claimed
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Info Card */}
        <div className="mt-8 bg-blue-900/20 border border-blue-600 rounded-lg p-6">
          <h3 className="font-semibold mb-3 text-blue-400">How Pro-Rata Distribution Works</h3>
          <ul className="space-y-2 text-slate-300 text-sm">
            <li>• Your claim amount is calculated as: (Total Distribution × Your Balance) ÷ Total Supply</li>
            <li>• Distributions respect frozen tokens from compliance modules</li>
            <li>• You can only claim once per distribution</li>
            <li>• Claims must be made within the specified claim period</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/**
 * Get color class for distribution status
 */
function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: "bg-slate-600 text-slate-200",
    ACTIVE: "bg-green-600 text-green-200",
    COMPLETED: "bg-blue-600 text-blue-200",
    CANCELLED: "bg-red-600 text-red-200",
  };
  return colors[status] || colors.PENDING;
}
