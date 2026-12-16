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
      setVestingInfo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load vesting information");
    } finally {
      setLoading(false);
    }
  };

  if (!user.isConnected) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="card-clean text-center py-16">
            <h1 className="text-4xl font-poppins font-bold mb-4">Vesting Schedule</h1>
            <p className="text-primary-500">Please connect your wallet to view vesting information</p>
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
          <h1 className="text-4xl font-poppins font-bold mb-2">Vesting Schedule</h1>
          <p className="text-primary-500">Track your token vesting progress and unlock timeline</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-l-4 border-l-red-500 rounded-custom p-4 mb-6">
            <p className="text-red-700 text-sm font-semibold">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="space-y-6">
            <div className="card-clean animate-pulse h-40"></div>
          </div>
        ) : !vestingInfo ? (
          <div className="card-clean text-center py-16">
            <p className="text-primary-500">No active vesting schedules</p>
            <p className="text-primary-400 text-sm mt-2">Your vesting information will appear here once activated</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <OverviewCard label="Total Amount" value={formatBalance(vestingInfo.totalAmount)} color="primary" />
              <OverviewCard label="Unlocked" value={formatBalance(vestingInfo.unlockedAmount)} color="green" />
              <OverviewCard label="Locked" value={formatBalance(vestingInfo.lockedAmount)} color="orange" />
              <OverviewCard label="Unlock %" value={formatPercent(vestingInfo.unlockPercentage)} color="purple" />
            </div>

            {/* Progress Section */}
            <div className="card-clean">
              <h2 className="text-xl font-poppins font-bold mb-6 text-foreground">Vesting Progress</h2>

              {/* Progress Bar */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-semibold text-primary-600">Unlock Progress</span>
                  <span className="font-bold text-foreground">{formatPercent(vestingInfo.unlockPercentage)}</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-primary-800 to-primary-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${vestingInfo.unlockPercentage}%` }}
                  ></div>
                </div>
              </div>

              {/* Timeline */}
              <div className="bg-primary-50 rounded-custom p-4 space-y-3">
                <div className="flex justify-between">
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Vesting Ends</p>
                    <p className="text-lg font-bold text-foreground">{formatDate(BigInt(vestingInfo.endTime.getTime() / 1000))}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-primary-600 font-semibold mb-1">Status</p>
                    <p className={`text-lg font-bold ${vestingInfo.isComplete ? "text-green-600" : "text-primary-600"}`}>
                      {vestingInfo.isComplete ? "✓ Complete" : "In Progress"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Breakdown */}
            <div className="card-clean">
              <h2 className="text-xl font-poppins font-bold mb-6 text-foreground">Token Breakdown</h2>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-4 bg-green-50 rounded-custom border border-green-200">
                  <div>
                    <p className="text-xs text-green-700 font-semibold mb-1">Unlocked Tokens</p>
                    <p className="text-xl font-bold text-green-700">{formatBalance(vestingInfo.unlockedAmount)}</p>
                  </div>
                  <div className="text-right text-sm text-green-600">
                    <p className="font-semibold">Available</p>
                    <p className="text-xs">Can claim or transfer</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-orange-50 rounded-custom border border-orange-200">
                  <div>
                    <p className="text-xs text-orange-700 font-semibold mb-1">Locked Tokens</p>
                    <p className="text-xl font-bold text-orange-700">{formatBalance(vestingInfo.lockedAmount)}</p>
                  </div>
                  <div className="text-right text-sm text-orange-600">
                    <p className="font-semibold">Vesting</p>
                    <p className="text-xs">{formatDate(BigInt(vestingInfo.endTime.getTime() / 1000))}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-primary-50 rounded-custom border border-primary-200">
                  <div>
                    <p className="text-xs text-primary-700 font-semibold mb-1">Total Allocation</p>
                    <p className="text-xl font-bold text-primary-800">{formatBalance(vestingInfo.totalAmount)}</p>
                  </div>
                  <div className="text-right text-sm text-primary-600">
                    <p className="font-semibold">100% Coverage</p>
                    <p className="text-xs">From distribution</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Vesting Schedule Info */}
            <div className="card-clean border-l-4 border-l-primary-800 bg-primary-50">
              <h3 className="font-poppins font-bold text-foreground mb-3">Vesting Schedule Types</h3>
              <div className="space-y-3 text-sm text-primary-700">
                <div className="p-3 bg-white rounded-custom border border-primary-200">
                  <p className="font-semibold text-foreground mb-1">LINEAR</p>
                  <p>Tokens unlock uniformly over the vesting period</p>
                </div>
                <div className="p-3 bg-white rounded-custom border border-primary-200">
                  <p className="font-semibold text-foreground mb-1">CLIFF</p>
                  <p>All tokens unlock at once after a cliff period</p>
                </div>
                <div className="p-3 bg-white rounded-custom border border-primary-200">
                  <p className="font-semibold text-foreground mb-1">GRADUATED</p>
                  <p>Tokens unlock in multiple milestones with different rates</p>
                </div>
              </div>
            </div>

            {/* Help Section */}
            <div className="card-clean border-l-4 border-l-green-600 bg-green-50">
              <h3 className="font-poppins font-bold text-foreground mb-3">How Vesting Works</h3>
              <ul className="space-y-2 text-sm text-green-700">
                <li>• Locked tokens are held in escrow during the vesting period</li>
                <li>• As you vest, locked tokens become unlocked and available</li>
                <li>• You can claim unlocked tokens at any time</li>
                <li>• Frozen tokens (from compliance) cannot be claimed until unfrozen</li>
                <li>• The vesting end date shows when all tokens will be unlocked</li>
              </ul>
            </div>
          </div>
        )}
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
  color: "primary" | "green" | "orange" | "purple";
}

function OverviewCard({ label, value, color }: OverviewCardProps) {
  const colorMap = {
    primary: "bg-primary-50 border-primary-200 text-primary-800",
    green: "bg-green-50 border-green-200 text-green-800",
    orange: "bg-orange-50 border-orange-200 text-orange-800",
    purple: "bg-purple-50 border-purple-200 text-purple-800",
  };

  return (
    <div className={`${colorMap[color]} backdrop-blur border rounded-custom p-4`}>
      <p className="text-xs font-semibold text-opacity-70 mb-2">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
