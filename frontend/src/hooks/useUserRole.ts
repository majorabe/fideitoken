/**
 * @title useUserRole Hook
 * @dev Query user role from AccessControl contract with caching
 */

import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "./useWeb3";
import { UserRoleState, UserRole, getDefaultPermissions } from "@/types/roles";

// AccessControl ABI - Minimal interface for role queries
const ACCESS_CONTROL_ABI = [
  "function getUserRoleType(address account) external view returns (uint256)",
  "function isOwner(address account) external view returns (bool)",
  "function isAdmin(address account) external view returns (bool)",
  "function canManageDistributions(address account) external view returns (bool)",
  "function canManageVesting(address account) external view returns (bool)",
  "function canManageCompliance(address account) external view returns (bool)",
];

interface RoleCacheEntry {
  data: UserRoleState;
  timestamp: number;
}

// Global cache for role data (5 minutes TTL)
const roleCache = new Map<string, RoleCacheEntry>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export function useUserRole() {
  const { user, provider, contracts } = useWeb3();
  const [roleState, setRoleState] = useState<UserRoleState>({
    address: null,
    role: UserRole.USER,
    isOwner: false,
    isAdmin: false,
    permissions: getDefaultPermissions(UserRole.USER),
    isLoading: true,
    error: null,
    lastChecked: 0,
  });

  useEffect(() => {
    if (!user.isConnected || !user.address || !provider || !contracts) {
      setRoleState({
        address: null,
        role: UserRole.USER,
        isOwner: false,
        isAdmin: false,
        permissions: getDefaultPermissions(UserRole.USER),
        isLoading: false,
        error: null,
        lastChecked: 0,
      });
      return;
    }

    queryUserRole();
  }, [user.address, user.isConnected, provider, contracts]);

  const queryUserRole = async () => {
    if (!user.address || !provider || !contracts) return;

    try {
      setRoleState((prev) => ({ ...prev, isLoading: true, error: null }));

      // Check cache first
      const cached = roleCache.get(user.address);
      const now = Date.now();

      if (cached && now - cached.timestamp < CACHE_TTL) {
        setRoleState({ ...cached.data, isLoading: false });
        return;
      }

      // Create contract instance
      const accessControlAddress = contracts.accessControl;
      if (!accessControlAddress) {
        throw new Error("AccessControl contract address not found");
      }

      const contract = new ethers.Contract(
        accessControlAddress,
        ACCESS_CONTROL_ABI,
        provider
      );

      // Query role information in parallel
      const [roleTypeNum, isOwner, isAdmin, canDistributions, canVesting, canCompliance] =
        await Promise.all([
          contract.getUserRoleType(user.address),
          contract.isOwner(user.address),
          contract.isAdmin(user.address),
          contract.canManageDistributions(user.address),
          contract.canManageVesting(user.address),
          contract.canManageCompliance(user.address),
        ]);

      const roleType = Number(roleTypeNum) as UserRole;
      const permissions = getDefaultPermissions(roleType);

      // Override with actual contract permissions if needed
      const finalPermissions = {
        ...permissions,
        canManageDistributions: canDistributions,
        canManageVesting: canVesting,
        canManageCompliance: canCompliance,
      };

      const newState: UserRoleState = {
        address: user.address,
        role: roleType,
        isOwner,
        isAdmin,
        permissions: finalPermissions,
        isLoading: false,
        error: null,
        lastChecked: now,
      };

      // Cache the result
      roleCache.set(user.address, {
        data: newState,
        timestamp: now,
      });

      setRoleState(newState);

      console.log(`✅ Role loaded for ${user.address}:`, {
        role: UserRole[roleType],
        isOwner,
        isAdmin,
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Error loading user role";

      console.error("❌ Failed to load role:", errorMessage);

      // Set error state but keep user connected
      setRoleState((prev) => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
    }
  };

  // Manual refresh function for explicit cache invalidation
  const refreshRole = async () => {
    if (user.address) {
      roleCache.delete(user.address);
    }
    await queryUserRole();
  };

  // Clear cache on disconnect
  useEffect(() => {
    if (!user.isConnected && user.address) {
      roleCache.delete(user.address);
    }
  }, [user.isConnected]);

  return {
    ...roleState,
    refreshRole,
    isLoading: roleState.isLoading,
    hasRole: (requiredRole: UserRole): boolean => {
      // Owner has all roles
      if (roleState.isOwner) return true;
      // Admin has all roles except Owner
      if (roleState.isAdmin && requiredRole !== UserRole.OWNER) return true;
      // Check exact role match
      return roleState.role >= requiredRole;
    },
  };
}

/**
 * Helper function to check if user can perform an action based on permission name
 */
export function useCheckPermission() {
  const role = useUserRole();

  return (permission: keyof typeof role.permissions): boolean => {
    const permValue = role.permissions[permission];
    return typeof permValue === "boolean" ? permValue : false;
  };
}
