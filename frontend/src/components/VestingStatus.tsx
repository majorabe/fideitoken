/**
 * @title Vesting Status Component
 * @dev Display vesting schedules and unlock progress
 */

"use client";

import { useEffect, useState } from "react";
import { useWeb3 } from "@/hooks/useWeb3";
import { formatBalance, formatDate, formatPercent } from "@/utils/formatting";
import { VestingInfo } from "@/types/contracts";

export function VestingStatus() {
  const { user, provider, signer, contracts } = useWeb3();
  const [vestingInfo, setVestingInfo] = useState<VestingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!provider || !user.isConnected || !contracts || !user.address) {
      setLoading(false);
      return;
    }

    loadVestingInfo();
  }, [provider, user.isConnected, contracts, user.address]);

  const loadVestingInfo = async () => {
    try {
      setLoading(true);
      setError(null);

      // This would fetch from the VestingScheduleManager contract
      // For now, we'll show the UI structure
      // In production, you'd call: vestingManager.getVestingInfo(user.address)

      setVestingInfo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load vesting information");
    } finally {
      setLoading(false);
    }
  };

  if (!user.isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-8 text-center">
            <h1 className="text-3xl font-bold mb-4">Vesting Schedule</h1>
            <p className="text-slate-300 mb-6">Please connect your wallet to view vesting information</p>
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
          <h1 className="text-3xl font-bold mb-2">Vesting Schedule</h1>
          <p className="text-slate-400">Track your token vesting progress and unlock timeline</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/50 border border-red-700 rounded-lg p-4 mb-6 text-red-200">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="space-y-6">
            <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6 animate-pulse">
              <div className="h-6 bg-slate-600 rounded mb-4 w-1/3"></div>
              <div className="h-4 bg-slate-600 rounded mb-2 w-2/3"></div>
              <div className="h-4 bg-slate-600 rounded w-1/2"></div>
            </div>
          </div>
        ) : !vestingInfo ? (
          <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-8 text-center">
            <p className="text-slate-400">No active vesting schedules</p>
            <p className="text-slate-500 text-sm mt-2">Your vesting information will appear here once activated</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <OverviewCard label="Total Amount" value={formatBalance(vestingInfo.totalAmount)} color="blue" />
              <OverviewCard label="Unlocked" value={formatBalance(vestingInfo.unlockedAmount)} color="green" />
              <OverviewCard label="Locked" value={formatBalance(vestingInfo.lockedAmount)} color="orange" />
              <OverviewCard label="Unlock %" value={formatPercent(vestingInfo.unlockPercentage)} color="purple" />
            </div>

            {/* Progress Bar */}
            <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Vesting Progress</h2>

              {/* Progress Visual */}
              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-400 text-sm">Unlock Progress</span>
                  <span className="font-semibold">{formatPercent(vestingInfo.unlockPercentage)}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-4 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${vestingInfo.unlockPercentage}%` }}
                  ></div>
                </div>
              </div>

              {/* Timeline Info */}
              <div className="bg-slate-800 rounded p-4 space-y-2">
                <div>
                  <p className="text-slate-400 text-sm">Vesting Ends</p>
                  <p className="text-lg font-semibold">{formatDate(BigInt(vestingInfo.endTime.getTime() / 1000))}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Status</p>
                  <p className={`text-lg font-semibold ${vestingInfo.isComplete ? "text-green-400" : "text-yellow-400"}`}>
                    {vestingInfo.isComplete ? "✓ Complete" : "In Progress"}
                  </p>
                </div>
              </div>
            </div>

            {/* Detailed Breakdown */}
            <div className="bg-slate-700/50 backdrop-blur border border-slate-600 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Vesting Breakdown</h2>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-4 bg-slate-800 rounded">
                  <div>
                    <p className="text-slate-400 text-sm">Unlocked Tokens</p>
                    <p className="text-xl font-semibold text-green-400">{formatBalance(vestingInfo.unlockedAmount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm">Available to Withdraw</p>
                    <p className="text-xs text-slate-500">Can claim or transfer</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-slate-800 rounded">
                  <div>
                    <p className="text-slate-400 text-sm">Locked Tokens</p>
                    <p className="text-xl font-semibold text-orange-400">{formatBalance(vestingInfo.lockedAmount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm">Will Unlock At</p>
                    <p className="text-xs text-slate-500">{formatDate(BigInt(vestingInfo.endTime.getTime() / 1000))}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-slate-800 rounded">
                  <div>
                    <p className="text-slate-400 text-sm">Total Allocation</p>
                    <p className="text-xl font-semibold text-blue-400">{formatBalance(vestingInfo.totalAmount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm">From Distribution</p>
                    <p className="text-xs text-slate-500">100% coverage</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Vesting Schedule Info */}
            <div className="bg-blue-900/20 border border-blue-600 rounded-lg p-6">
              <h3 className="font-semibold mb-3 text-blue-400">Vesting Schedule Types</h3>
              <div className="space-y-2 text-slate-300 text-sm">
                <div>
                  <p className="font-semibold mb-1">LINEAR</p>
                  <p>Tokens unlock uniformly over the vesting period</p>
                </div>
                <div>
                  <p className="font-semibold mb-1">CLIFF</p>
                  <p>All tokens unlock at once after a cliff period</p>
                </div>
                <div>
                  <p className="font-semibold mb-1">GRADUATED</p>
                  <p>Tokens unlock in multiple milestones with different rates</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Help Section */}
        <div className="mt-8 bg-green-900/20 border border-green-600 rounded-lg p-6">
          <h3 className="font-semibold mb-3 text-green-400">How Vesting Works</h3>
          <ul className="space-y-2 text-slate-300 text-sm">
            <li>• Locked tokens are held in escrow during the vesting period</li>
            <li>• As you vest, locked tokens become unlocked and available</li>
            <li>• You can claim unlocked tokens at any time</li>
            <li>• Frozen tokens (from compliance) cannot be claimed until unfrozen</li>
            <li>• The vesting end date shows when all tokens will be unlocked</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/**
 * Overview Card Component
 */
interface OverviewCardProps {
  label: string;
  value: string;
  color: "blue" | "green" | "orange" | "purple";
}

function OverviewCard({ label, value, color }: OverviewCardProps) {
  const colorMap = {
    blue: "bg-blue-500/20 border-blue-600 text-blue-400",
    green: "bg-green-500/20 border-green-600 text-green-400",
    orange: "bg-orange-500/20 border-orange-600 text-orange-400",
    purple: "bg-purple-500/20 border-purple-600 text-purple-400",
  };

  return (
    <div className={`${colorMap[color]} backdrop-blur border rounded-lg p-4`}>
      <p className="text-slate-400 text-sm mb-2">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
