/**
 * @title Tipos de Roles y Permisos
 * @dev Definiciones TypeScript para el sistema de roles T-REX
 */

export enum UserRole {
  USER = 0,
  DISTRIBUTION_MANAGER = 1,
  VESTING_MANAGER = 2,
  ADMIN = 3,
  OWNER = 4,
}

export interface UserPermissions {
  canViewDashboard: boolean;
  canViewDistributions: boolean;
  canViewVesting: boolean;
  canViewClasses: boolean;

  canCreateDistribution: boolean;
  canEditDistribution: boolean;
  canDeleteDistribution: boolean;

  canCreateVesting: boolean;
  canEditVesting: boolean;
  canDeleteVesting: boolean;

  canManageClasses: boolean;
  canManageCompliance: boolean;
  canManageIdentities: boolean;

  canManageUsers: boolean;
  canManageRoles: boolean;
  canTransferOwnership: boolean;
}

export interface UserRoleState {
  address: string | null;
  role: UserRole;
  isOwner: boolean;
  isAdmin: boolean;
  permissions: UserPermissions;
  isLoading: boolean;
  error: string | null;
  lastChecked: number;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.USER]: "Usuario",
  [UserRole.DISTRIBUTION_MANAGER]: "Gestor de Distribuciones",
  [UserRole.VESTING_MANAGER]: "Gestor de Vesting",
  [UserRole.ADMIN]: "Administrador",
  [UserRole.OWNER]: "Propietario",
};

export const ROLE_BADGE_COLORS: Record<UserRole, string> = {
  [UserRole.USER]: "bg-slate-100 text-slate-800",
  [UserRole.DISTRIBUTION_MANAGER]: "bg-blue-100 text-blue-800",
  [UserRole.VESTING_MANAGER]: "bg-purple-100 text-purple-800",
  [UserRole.ADMIN]: "bg-orange-100 text-orange-800",
  [UserRole.OWNER]: "bg-red-100 text-red-800",
};

export function getDefaultPermissions(role: UserRole): UserPermissions {
  switch (role) {
    case UserRole.OWNER:
      return {
        canViewDashboard: true,
        canViewDistributions: true,
        canViewVesting: true,
        canViewClasses: true,
        canCreateDistribution: true,
        canEditDistribution: true,
        canDeleteDistribution: true,
        canCreateVesting: true,
        canEditVesting: true,
        canDeleteVesting: true,
        canManageClasses: true,
        canManageCompliance: true,
        canManageIdentities: true,
        canManageUsers: true,
        canManageRoles: true,
        canTransferOwnership: true,
      };

    case UserRole.ADMIN:
      return {
        canViewDashboard: true,
        canViewDistributions: true,
        canViewVesting: true,
        canViewClasses: true,
        canCreateDistribution: true,
        canEditDistribution: true,
        canDeleteDistribution: true,
        canCreateVesting: true,
        canEditVesting: true,
        canDeleteVesting: true,
        canManageClasses: true,
        canManageCompliance: true,
        canManageIdentities: true,
        canManageUsers: true,
        canManageRoles: true,
        canTransferOwnership: false,
      };

    case UserRole.DISTRIBUTION_MANAGER:
      return {
        canViewDashboard: true,
        canViewDistributions: true,
        canViewVesting: false,
        canViewClasses: true,
        canCreateDistribution: true,
        canEditDistribution: true,
        canDeleteDistribution: false,
        canCreateVesting: false,
        canEditVesting: false,
        canDeleteVesting: false,
        canManageClasses: false,
        canManageCompliance: false,
        canManageIdentities: false,
        canManageUsers: false,
        canManageRoles: false,
        canTransferOwnership: false,
      };

    case UserRole.VESTING_MANAGER:
      return {
        canViewDashboard: true,
        canViewDistributions: false,
        canViewVesting: true,
        canViewClasses: true,
        canCreateDistribution: false,
        canEditDistribution: false,
        canDeleteDistribution: false,
        canCreateVesting: true,
        canEditVesting: true,
        canDeleteVesting: false,
        canManageClasses: false,
        canManageCompliance: false,
        canManageIdentities: false,
        canManageUsers: false,
        canManageRoles: false,
        canTransferOwnership: false,
      };

    case UserRole.USER:
    default:
      return {
        canViewDashboard: true,
        canViewDistributions: true,
        canViewVesting: true,
        canViewClasses: true,
        canCreateDistribution: false,
        canEditDistribution: false,
        canDeleteDistribution: false,
        canCreateVesting: false,
        canEditVesting: false,
        canDeleteVesting: false,
        canManageClasses: false,
        canManageCompliance: false,
        canManageIdentities: false,
        canManageUsers: false,
        canManageRoles: false,
        canTransferOwnership: false,
      };
  }
}

export function isAdministrator(role: UserRole): boolean {
  return role === UserRole.ADMIN || role === UserRole.OWNER;
}

export function isManager(role: UserRole): boolean {
  return (
    role === UserRole.DISTRIBUTION_MANAGER ||
    role === UserRole.VESTING_MANAGER ||
    isAdministrator(role)
  );
}
