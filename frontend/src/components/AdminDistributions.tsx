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

  // Form state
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

  const handleCreateDistribution = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!signer || !contracts) return;

    try {
      setError(null);

      // Here you would call: distributionManager.createDistribution(...)
      // This is a placeholder for the actual implementation

      console.log("Creating distribution:", formData);

      // Reset form
      setFormData({ name: "", totalAmount: "", tokenContracts: "" });
      setShowCreateForm(false);

      // Reload distributions
      await loadDistributions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create distribution");
    }
  };

  if (!user.isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-8 text-center">
            <h1 className="text-3xl font-bold mb-4">Admin Distributions</h1>
            <p className="text-slate-300 mb-6">Please connect your wallet to manage distributions</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Distribution Manager</h1>
            <p className="text-slate-400">Create and manage token distributions</p>
          </div>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-semibold transition"
          >
            {showCreateForm ? "Cancel" : "+ Create Distribution"}
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/50 border border-red-700 rounded-lg p-4 mb-6 text-red-200">
            {error}
          </div>
        )}

        {/* Create Form */}
        {showCreateForm && (
          <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold mb-6">Create New Distribution</h2>

            <form onSubmit={handleCreateDistribution} className="space-y-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium mb-2">Distribution Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Q4 2024 Dividend"
                  className="w-full bg-slate-800 border border-slate-600 rounded px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-400"
                  required
                />
              </div>

              {/* Total Amount */}
              <div>
                <label className="block text-sm font-medium mb-2">Total Amount (USDC)</label>
                <input
                  type="number"
                  value={formData.totalAmount}
                  onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                  placeholder="1000"
                  step="0.01"
                  className="w-full bg-slate-800 border border-slate-600 rounded px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-400"
                  required
                />
              </div>

              {/* Token Contracts */}
              <div>
                <label className="block text-sm font-medium mb-2">Token Contract Addresses (comma-separated)</label>
                <textarea
                  value={formData.tokenContracts}
                  onChange={(e) => setFormData({ ...formData, tokenContracts: e.target.value })}
                  placeholder="0x1234..., 0x5678..."
                  rows={3}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-400"
                  required
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full bg-green-600 hover:bg-green-700 py-3 rounded font-semibold transition"
              >
                Create Distribution
              </button>
            </form>
          </div>
        )}

        {/* Distributions List */}
        <div>
          <h2 className="text-2xl font-semibold mb-6">Active Distributions</h2>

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
              <p className="text-slate-400">No distributions created yet</p>
              <p className="text-slate-500 text-sm mt-2">Click "Create Distribution" to get started</p>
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
        <div className="mt-12 bg-blue-900/20 border border-blue-600 rounded-lg p-6">
          <h3 className="font-semibold mb-3 text-blue-400">Distribution Lifecycle</h3>
          <div className="space-y-3 text-slate-300 text-sm">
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
      // Here you would call: distributionManager.startDistribution(distributionId, duration)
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
      // Here you would call: distributionManager.completeDistribution(distributionId)
      console.log("Completing distribution:", distribution.id.toString());
      await onRefresh();
    } catch (err) {
      console.error("Failed to complete distribution:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-semibold">{distribution.name}</h3>
          <p className="text-slate-400 text-sm">Distribution #{distribution.id.toString()}</p>
        </div>
        <div className={`px-3 py-1 rounded text-sm font-semibold ${getStatusColor(distribution.status)}`}>
          {distribution.status}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div>
          <p className="text-slate-400 text-sm">Total Amount</p>
          <p className="text-lg font-semibold">{formatUSDC(distribution.totalAmount)} USDC</p>
        </div>
        <div>
          <p className="text-slate-400 text-sm">Distributed</p>
          <p className="text-lg font-semibold">{formatUSDC(distribution.distributedAmount)} USDC</p>
        </div>
        <div>
          <p className="text-slate-400 text-sm">Remaining</p>
          <p className="text-lg font-semibold text-orange-400">{formatUSDC(distribution.remainingAmount)} USDC</p>
        </div>
        <div>
          <p className="text-slate-400 text-sm">Distribution %</p>
          <p className="text-lg font-semibold">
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
            className={`flex-1 py-2 rounded font-semibold transition ${
              isUpdating
                ? "bg-slate-600 text-slate-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {isUpdating ? "Processing..." : "Start Distribution"}
          </button>
        )}

        {distribution.status === "ACTIVE" && (
          <button
            onClick={handleCompleteDistribution}
            disabled={isUpdating}
            className={`flex-1 py-2 rounded font-semibold transition ${
              isUpdating
                ? "bg-slate-600 text-slate-400 cursor-not-allowed"
                : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {isUpdating ? "Processing..." : "Complete Distribution"}
          </button>
        )}

        {distribution.status === "COMPLETED" && (
          <div className="flex-1 py-2 rounded font-semibold text-center bg-slate-600 text-slate-400">
            Distribution Complete
          </div>
        )}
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
