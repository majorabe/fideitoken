/**
 * @title Formatting Utilities
 * @dev Helper functions for formatting blockchain values
 */

/**
 * Format Ethereum address to shortened form
 * @param address Full Ethereum address
 * @returns Shortened address (0x1234...5678)
 */
export function formatAddress(address: string | null): string {
  if (!address) return "0x0000...0000";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Format BigInt balance to decimal string
 * @param balance Balance in wei
 * @param decimals Number of decimal places (default: 18 for ETH)
 * @returns Formatted balance string
 */
export function formatBalance(balance: BigInt, decimals: number = 18): string {
  if (!balance) return "0";

  const balanceStr = balance.toString().padStart(decimals + 1, "0");
  const integerPart = balanceStr.slice(0, -decimals) || "0";
  const decimalPart = balanceStr.slice(-decimals).padStart(decimals, "0");

  // Remove trailing zeros from decimal part
  const trimmedDecimal = decimalPart.replace(/0+$/, "");

  if (trimmedDecimal.length === 0) {
    return integerPart;
  }

  return `${integerPart}.${trimmedDecimal}`;
}

/**
 * Format USDC balance (6 decimals)
 * @param balance Balance in smallest units
 * @returns Formatted USDC balance
 */
export function formatUSDC(balance: BigInt): string {
  return formatBalance(balance, 6);
}

/**
 * Convert timestamp to readable date
 * @param timestamp Unix timestamp in seconds
 * @returns Formatted date string
 */
export function formatDate(timestamp: BigInt): string {
  const ms = Number(timestamp) * 1000;
  return new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format percentage with 2 decimal places
 * @param value Percentage value (0-100)
 * @returns Formatted percentage string
 */
export function formatPercent(value: number | BigInt): string {
  const num = typeof value === "bigint" ? Number(value) : value;
  return `${num.toFixed(2)}%`;
}

/**
 * Shorten contract name for display
 * @param contractName Full contract name
 * @returns Shortened display name
 */
export function formatContractName(contractName: string): string {
  const names: Record<string, string> = {
    mockUSDC: "Mock USDC",
    distributionManager: "Distribution Manager",
    vestingScheduleManager: "Vesting Manager",
    investmentClassRegistry: "Class Registry",
  };
  return names[contractName] || contractName;
}
