/**
 * @title RoleContext
 * @dev Global context for user role and permissions management
 */

"use client";

import React, { createContext, useContext, ReactNode } from "react";
import { UserRoleState, UserRole } from "@/types/roles";
import { useUserRole } from "@/hooks/useUserRole";

interface RoleContextType extends UserRoleState {
  refreshRole: () => Promise<void>;
  hasRole: (requiredRole: UserRole) => boolean;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

/**
 * Provider component - wrap entire app with this
 */
export function RoleProvider({ children }: { children: ReactNode }) {
  const userRole = useUserRole();

  const value: RoleContextType = {
    ...userRole,
    address: userRole.address,
    role: userRole.role,
    isOwner: userRole.isOwner,
    isAdmin: userRole.isAdmin,
    permissions: userRole.permissions,
    isLoading: userRole.isLoading,
    error: userRole.error,
    lastChecked: userRole.lastChecked,
    refreshRole: userRole.refreshRole,
    hasRole: userRole.hasRole,
  };

  return (
    <RoleContext.Provider value={value}>
      {children}
    </RoleContext.Provider>
  );
}

/**
 * Hook to access role context
 */
export function useRole(): RoleContextType {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error("useRole must be used within RoleProvider");
  }
  return context;
}

/**
 * Hook to check if user is admin or owner
 */
export function useIsAdmin(): boolean {
  const role = useRole();
  return role.isAdmin || role.isOwner;
}

/**
 * Hook to check if user is owner
 */
export function useIsOwner(): boolean {
  const role = useRole();
  return role.isOwner;
}

/**
 * Hook to get user's specific role
 */
export function useUserRoleType(): UserRole {
  const role = useRole();
  return role.role;
}

/**
 * Hook to check if user has permission
 */
export function useHasPermission(permission: keyof typeof role.permissions): boolean;
export function useHasPermission(permission: string): boolean {
  const role = useRole();
  const perms = role.permissions as Record<string, boolean>;
  return perms[permission] ?? false;
}

/**
 * Hook to get all user permissions
 */
export function usePermissions() {
  const role = useRole();
  return role.permissions;
}

/**
 * Hook to check if loading
 */
export function useRoleLoading(): boolean {
  const role = useRole();
  return role.isLoading;
}

/**
 * Hook to get role errors
 */
export function useRoleError(): string | null {
  const role = useRole();
  return role.error;
}
