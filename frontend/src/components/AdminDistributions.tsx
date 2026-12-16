/**
 * @title Admin Distribution Manager Component
 * @dev Interface for admins to create and manage token distributions
 */

"use client";

import { useEffect, useState } from "react";
import { useWeb3 } from "@/hooks/useWeb3";
import { formatBalance, formatUSDC, formatDate } from "@/utils/formatting";
import { DistributionInfo } from "@/types/contracts";

export function AdminDistributions() {
  const { user, provider, signer, contracts } = useWeb3();
  const [distributions, setDistributions] = useState<DistributionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    totalAmount: "",
    tokenContracts: "",
  });

  useEffect(() => {
    if (!provider || !user.isConnected || !contracts) {
      setLoading(false);
      return;
    }

    loadDistributions();
  }, [provider, user.isConnected, contracts]);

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

  const handleCreateDistribution = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!signer || !contracts) return;

    try {
      setError(null);
      console.log("Creating distribution:", formData);
      setFormData({ name: "", totalAmount: "", tokenContracts: "" });
      setShowCreateForm(false);
      await loadDistributions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create distribution");
    }
  };

  if (!user.isConnected) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="card-clean text-center py-16">
            <h1 className="text-4xl font-poppins font-bold mb-4">Admin Distributions</h1>
            <p className="text-primary-500">Please connect your wallet to manage distributions</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-poppins font-bold mb-2">Distribution Manager</h1>
            <p className="text-primary-500">Create and manage token distributions</p>
          </div>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="btn-primary"
          >
            {showCreateForm ? "Cancel" : "+ Create Distribution"}
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-l-4 border-l-red-500 rounded-custom p-4 mb-6">
            <p className="text-red-700 text-sm font-semibold">{error}</p>
          </div>
        )}

        {/* Create Form */}
        {showCreateForm && (
          <div className="card-clean mb-8">
            <h2 className="text-xl font-poppins font-bold mb-6 text-foreground">Create New Distribution</h2>

            <form onSubmit={handleCreateDistribution} className="space-y-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">Distribution Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Q4 2024 Dividend"
                  required
                />
              </div>

              {/* Total Amount */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">Total Amount (USDC)</label>
                <input
                  type="number"
                  value={formData.totalAmount}
                  onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                  placeholder="1000"
                  step="0.01"
                  required
                />
              </div>

              {/* Token Contracts */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">Token Contract Addresses (comma-separated)</label>
                <textarea
                  value={formData.tokenContracts}
                  onChange={(e) => setFormData({ ...formData, tokenContracts: e.target.value })}
                  placeholder="0x1234..., 0x5678..."
                  rows={3}
                  required
                />
              </div>

              {/* Submit Button */}
              <button type="submit" className="btn-primary w-full">
                Create Distribution
              </button>
            </form>
          </div>
        )}

        {/* Distributions List */}
        <div>
          <h2 className="text-2xl font-poppins font-bold mb-6 text-foreground">Active Distributions</h2>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card-clean animate-pulse">
                  <div className="h-6 bg-secondary rounded mb-4 w-1/3"></div>
                </div>
              ))}
            </div>
          ) : distributions.length === 0 ? (
            <div className="card-clean text-center py-12">
              <p className="text-primary-500">No distributions created yet</p>
              <p className="text-primary-400 text-sm mt-2">Click "Create Distribution" to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {distributions.map((dist) => (
                <DistributionRow key={dist.id.toString()} distribution={dist} onRefresh={loadDistributions} />
              ))}
            </div>
          )}
        </div>

        {/* Help Section */}
        <div className="mt-12 card-clean border-l-4 border-l-primary-800 bg-primary-50">
          <h3 className="font-poppins font-bold text-foreground mb-3">Distribution Lifecycle</h3>
          <div className="space-y-3 text-sm text-primary-700">
            <div>
              <p className="font-semibold mb-1">1. Create Distribution</p>
              <p>Specify name, total amount, and token contracts to include</p>
            </div>
            <div>
              <p className="font-semibold mb-1">2. Start Distribution</p>
              <p>Activate distribution and set claim duration</p>
            </div>
            <div>
              <p className="font-semibold mb-1">3. Investors Claim</p>
              <p>Users claim their pro-rata share during the claim window</p>
            </div>
            <div>
              <p className="font-semibold mb-1">4. Complete Distribution</p>
              <p>Finalize distribution and handle any remaining unclaimed tokens</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Distribution Row Component
 */
interface DistributionRowProps {
  distribution: DistributionInfo;
  onRefresh: () => void;
}

function DistributionRow({ distribution, onRefresh }: DistributionRowProps) {
  const { signer, contracts } = useWeb3();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStartDistribution = async () => {
    if (!signer || !contracts) return;

    try {
      setIsUpdating(true);
      console.log("Starting distribution:", distribution.id.toString());
      await onRefresh();
    } catch (err) {
      console.error("Failed to start distribution:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCompleteDistribution = async () => {
    if (!signer || !contracts) return;

    try {
      setIsUpdating(true);
      console.log("Completing distribution:", distribution.id.toString());
      await onRefresh();
    } catch (err) {
      console.error("Failed to complete distribution:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="card-clean">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-poppins font-bold text-foreground">{distribution.name}</h3>
          <p className="text-sm text-primary-500">Distribution #{distribution.id.toString()}</p>
        </div>
        <div className={`px-3 py-1 rounded-custom text-sm font-semibold ${getStatusColor(distribution.status)}`}>
          {distribution.status}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div>
          <p className="text-xs text-primary-600 font-semibold mb-1">Total Amount</p>
          <p className="text-lg font-bold text-foreground">{formatUSDC(distribution.totalAmount)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-primary-600 font-semibold mb-1">Distributed</p>
          <p className="text-lg font-bold text-foreground">{formatUSDC(distribution.distributedAmount)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-primary-600 font-semibold mb-1">Remaining</p>
          <p className="text-lg font-bold text-primary-600">{formatUSDC(distribution.remainingAmount)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-primary-600 font-semibold mb-1">Distribution %</p>
          <p className="text-lg font-bold text-foreground">
            {distribution.totalAmount > 0n
              ? `${((Number(distribution.distributedAmount) * 100) / Number(distribution.totalAmount)).toFixed(1)}%`
              : "0%"}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        {distribution.status === "PENDING" && (
          <button
            onClick={handleStartDistribution}
            disabled={isUpdating}
            className="btn-primary flex-1"
          >
            {isUpdating ? "Processing..." : "Start Distribution"}
          </button>
        )}

        {distribution.status === "ACTIVE" && (
          <button
            onClick={handleCompleteDistribution}
            disabled={isUpdating}
            className="btn-primary flex-1"
          >
            {isUpdating ? "Processing..." : "Complete Distribution"}
          </button>
        )}

        {distribution.status === "COMPLETED" && (
          <div className="flex-1 py-3 rounded-custom font-semibold text-center bg-primary-100 text-primary-800 border border-primary-200">
            Distribution Complete
          </div>
        )}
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
