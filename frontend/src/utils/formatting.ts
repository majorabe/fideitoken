/**
 * @title Formatting Utilities
 * @dev Helper functions for formatting blockchain values
 */

/**
 * Dirección corta: 0x7099…79C8.
 * Es el único recorte de direcciones de la interfaz.
 */
export function shortAddress(address: string | null | undefined): string {
  if (!address) return "—";
  const value = address.trim();
  if (value.length < 10) return value;
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

/**
 * Format Ethereum address to shortened form
 * @param address Full Ethereum address
 * @returns Shortened address (0x1234…5678)
 */
export function formatAddress(address: string | null): string {
  return shortAddress(address);
}

/**
 * Saldo de token con 2 decimales y separador de miles (1.234,56).
 */
/** Muestra un número que la persona escribió (1000.5) como 1.000,50. */
export function formatCantidadIngresada(valor: string): string {
  const limpio = valor.trim();
  if (!/^\d+(\.\d+)?$/.test(limpio)) return valor;
  const [entero, frac = ""] = limpio.split(".");
  const grouped = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${grouped},${(frac + "00").slice(0, 2)}`;
}

export function formatTokenAmount(value: bigint, decimals: number): string {
  const negative = value < 0n;
  const scale = 10n ** BigInt(decimals);
  const abs = negative ? -value : value;
  let whole = abs / scale;
  const fraction = abs % scale;
  const step = decimals > 2 ? 10n ** BigInt(decimals - 2) : 1n;
  let cents = decimals >= 2 ? fraction / step : fraction * 10n ** BigInt(2 - decimals);
  if (decimals > 2 && (fraction % step) * 2n >= step) cents += 1n;
  if (cents >= 100n) {
    whole += 1n;
    cents -= 100n;
  }
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}${grouped},${cents.toString().padStart(2, "0")}`;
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
