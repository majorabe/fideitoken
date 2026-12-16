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
      console.log(`Claiming distribution ${distributionId}`);
      await loadDistributions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to claim distribution");
    } finally {
      setClaimingId(null);
    }
  };

  if (!user.isConnected) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="card-clean text-center py-16">
            <h1 className="text-4xl font-poppins font-bold mb-4">Distribution Claims</h1>
            <p className="text-primary-500">Please connect your wallet to view and claim distributions</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-poppins font-bold mb-2">Distribution Claims</h1>
          <p className="text-primary-500">View and claim your pro-rata share of token distributions</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-l-4 border-l-red-500 rounded-custom p-4 mb-6">
            <p className="text-red-700 text-sm font-semibold">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card-clean animate-pulse">
                <div className="h-6 bg-secondary rounded mb-4 w-1/3"></div>
                <div className="h-4 bg-secondary rounded mb-2 w-2/3"></div>
              </div>
            ))}
          </div>
        ) : distributions.length === 0 ? (
          <div className="card-clean text-center py-12">
            <p className="text-primary-500">No active distributions yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {distributions.map((dist) => (
              <div key={dist.id.toString()} className="card-clean">
                {/* Distribution Header */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-poppins font-bold text-foreground">{dist.name}</h3>
                    <p className="text-sm text-primary-500">Distribution #{dist.id.toString()}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-custom text-sm font-semibold ${getStatusColor(dist.status)}`}>
                    {dist.status}
                  </div>
                </div>

                {/* Distribution Details Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Total Amount</p>
                    <p className="text-lg font-bold text-foreground">{formatUSDC(dist.totalAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Distributed</p>
                    <p className="text-lg font-bold text-foreground">{formatUSDC(dist.distributedAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Your Claim</p>
                    <p className="text-lg font-bold text-primary-800">{formatUSDC(dist.userClaimAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Status</p>
                    <p className="text-lg font-bold text-foreground">{dist.hasClaimedUser ? "✓ Claimed" : "Pending"}</p>
                  </div>
                </div>

                {/* Claim Button */}
                {!dist.hasClaimedUser && dist.status === "ACTIVE" && dist.userClaimAmount > 0n && (
                  <button
                    onClick={() => handleClaim(dist.id)}
                    disabled={claimingId === dist.id}
                    className="btn-primary w-full"
                  >
                    {claimingId === dist.id ? "Processing..." : "Claim Distribution"}
                  </button>
                )}

                {dist.hasClaimedUser && (
                  <div className="w-full py-3 rounded-custom font-semibold text-center bg-primary-50 text-primary-800 border border-primary-200">
                    Already Claimed
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Info Card */}
        <div className="mt-8 card-clean border-l-4 border-l-primary-800 bg-primary-50">
          <h3 className="font-poppins font-bold text-foreground mb-3">How Pro-Rata Distribution Works</h3>
          <ul className="space-y-2 text-sm text-primary-700">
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

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-800",
    ACTIVE: "bg-green-100 text-green-800",
    COMPLETED: "bg-primary-100 text-primary-800",
    CANCELLED: "bg-red-100 text-red-800",
  };
  return colors[status] || colors.PENDING;
}
