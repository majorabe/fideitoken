/**
 * @title Contract Types
 * @dev TypeScript interfaces for smart contracts
 */

// Mock USDC
export interface MockUSDC {
  balanceOf: (account: string) => Promise<BigInt>;
  allowance: (owner: string, spender: string) => Promise<BigInt>;
  approve: (spender: string, amount: BigInt) => Promise<void>;
  mint: (to: string, amount: BigInt) => Promise<void>;
  burn: (amount: BigInt) => Promise<void>;
  decimals: () => Promise<number>;
  totalSupply: () => Promise<BigInt>;
  transfer: (to: string, amount: BigInt) => Promise<void>;
}

// Distribution Manager
export interface Distribution {
  id: BigInt;
  name: string;
  paymentToken: string;
  totalAmount: BigInt;
  distributedAmount: BigInt;
  snapshotBlockNumber: BigInt;
  createdAt: BigInt;
  claimStartTime: BigInt;
  claimEndTime: BigInt;
  status: number; // 0=PENDING, 1=ACTIVE, 2=COMPLETED, 3=CANCELLED
}

export interface DistributionManager {
  createDistribution: (
    name: string,
    paymentToken: string,
    totalAmount: BigInt,
    snapshotBlockNumber: BigInt,
    tokenContracts: string[]
  ) => Promise<BigInt>;

  startDistribution: (
    distributionId: BigInt,
    claimDurationSeconds: BigInt
  ) => Promise<void>;

  claimDistribution: (distributionId: BigInt) => Promise<void>;

  completeDistribution: (distributionId: BigInt) => Promise<void>;

  getRemainingAmount: (distributionId: BigInt) => Promise<BigInt>;

  hasClaimed: (distributionId: BigInt, investor: string) => Promise<boolean>;

  getClaimAmount: (distributionId: BigInt, investor: string) => Promise<BigInt>;
}

// Vesting Schedule Manager
export interface VestingSchedule {
  vestingType: number; // 0=LINEAR, 1=CLIFF, 2=GRADUATED
  startTime: BigInt;
  endTime: BigInt;
  totalAmount: BigInt;
  cliffDuration: BigInt;
}

export interface VestingScheduleManager {
  createLinearVesting: (
    investor: string,
    totalAmount: BigInt,
    vestingDaysFromNow: BigInt
  ) => Promise<void>;

  createCliffVesting: (
    investor: string,
    totalAmount: BigInt,
    cliffDaysFromNow: BigInt
  ) => Promise<void>;

  getLockedAmount: (investor: string) => Promise<BigInt>;

  getUnlockedAmount: (investor: string) => Promise<BigInt>;

  getTotalAmount: (investor: string) => Promise<BigInt>;

  getUnlockPercentage: (investor: string) => Promise<BigInt>;

  isVestingComplete: (investor: string) => Promise<boolean>;
}

// Investment Class Registry
export interface InvestmentClassRegistry {
  registerClass: (tokenAddress: string, classType: number) => Promise<void>;

  getClass: (tokenAddress: string) => Promise<string>;

  getTokensForClass: (classType: number) => Promise<string[]>;

  getTokenCountForClass: (classType: number) => Promise<BigInt>;
}

// Contract Addresses
export interface ContractAddresses {
  mockUSDC: string;
  distributionManager: string;
  vestingScheduleManager: string;
  investmentClassRegistry: string;
  accessControl?: string;
  token?: string;
  identityRegistry?: string;
  trustedIssuersRegistry?: string;
  idFactory?: string;
  claimIssuer?: string;
  platformKyc?: string;
  kycDirectory?: string;
  kycSigningKey?: string;
}

export type WalletKind = "metamask" | "rabby" | "embedded" | "other";

// User State
export interface UserState {
  address: string | null;
  balance: BigInt;
  isConnected: boolean;
  chainId: number;
  walletKind: WalletKind | null;
  walletName: string | null;
}

// Distribution Info
export interface DistributionInfo {
  id: BigInt;
  name: string;
  totalAmount: BigInt;
  distributedAmount: BigInt;
  status: "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  claimStartTime: Date;
  claimEndTime: Date;
  hasClaimedUser: boolean;
  userClaimAmount: BigInt;
  remainingAmount: BigInt;
}

// Vesting Info
export interface VestingInfo {
  totalAmount: BigInt;
  lockedAmount: BigInt;
  unlockedAmount: BigInt;
  unlockPercentage: number;
  endTime: Date;
  isComplete: boolean;
}
