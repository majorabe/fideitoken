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

export const ROLE_SUMMARY: Record<UserRole, string> = {
  [UserRole.USER]:
    "Ves y reclamás lo de esta cartera: distribuciones, desbloqueo y clases. No creás ni modificás nada del sistema.",
  [UserRole.DISTRIBUTION_MANAGER]:
    "Creás y editás distribuciones para todos los inversores. El vesting, las clases, el cumplimiento y los roles quedan fuera.",
  [UserRole.VESTING_MANAGER]:
    "Creás y editás cronogramas de desbloqueo. Las distribuciones, las clases, el cumplimiento y los roles quedan fuera.",
  [UserRole.ADMIN]:
    "Gestionás distribuciones, vesting, clases, cumplimiento y roles. La propiedad del contrato queda en el propietario.",
  [UserRole.OWNER]:
    "Tenés el control del contrato, incluida la transferencia de la propiedad. También podés hacer todo lo del administrador.",
};

export const ROLE_CAN: Record<UserRole, string[]> = {
  [UserRole.USER]: [
    "Ver distribuciones y reclamar la parte de esta cartera",
    "Ver el cronograma de desbloqueo",
    "Ver las clases de inversión",
  ],
  [UserRole.DISTRIBUTION_MANAGER]: [
    "Ver, crear y editar distribuciones",
    "Ver las clases de inversión",
  ],
  [UserRole.VESTING_MANAGER]: [
    "Ver, crear y editar cronogramas de desbloqueo",
    "Ver las clases de inversión",
  ],
  [UserRole.ADMIN]: [
    "Crear, editar y borrar distribuciones y vesting",
    "Gestionar clases, cumplimiento e identidades",
    "Asignar y quitar roles",
  ],
  [UserRole.OWNER]: [
    "Todo lo del administrador",
    "Transferir la propiedad del contrato",
  ],
};

export const ROLE_OUTSIDE: Record<UserRole, string[]> = {
  [UserRole.USER]: [
    "Crear o editar distribuciones, vesting o clases",
    "Cambiar reglas de cumplimiento",
    "Asignar roles o transferir la propiedad",
  ],
  [UserRole.DISTRIBUTION_MANAGER]: [
    "Borrar una distribución",
    "Tocar vesting, cumplimiento o identidades",
    "Asignar roles",
  ],
  [UserRole.VESTING_MANAGER]: [
    "Borrar un cronograma",
    "Tocar distribuciones, cumplimiento o identidades",
    "Asignar roles",
  ],
  [UserRole.ADMIN]: ["Transferir la propiedad del contrato"],
  [UserRole.OWNER]: [],
};

export interface ZoneAction {
  title: string;
  detail: string;
  href: string;
  zone: "cuenta" | "admin";
  permission: keyof UserPermissions;
  openedBy: string;
}

export const ZONE_ACTIONS: ZoneAction[] = [
  {
    title: "Identidad",
    detail: "Pedir el KYC de esta cartera y guardar el claim",
    href: "/kyc",
    zone: "cuenta",
    permission: "canViewDashboard",
    openedBy: "Cualquier cartera conectada",
  },
  {
    title: "Distribuciones",
    detail: "Ver y reclamar la parte de esta cartera",
    href: "/distributions",
    zone: "cuenta",
    permission: "canViewDistributions",
    openedBy: "Cualquier cartera conectada",
  },
  {
    title: "Desbloqueo",
    detail: "Ver cuánto de esta cartera está liberado",
    href: "/vesting",
    zone: "cuenta",
    permission: "canViewVesting",
    openedBy: "Usuario, gestor de vesting, administrador o propietario",
  },
  {
    title: "Clases",
    detail: "Ver las clases de inversión publicadas",
    href: "/classes",
    zone: "cuenta",
    permission: "canViewClasses",
    openedBy: "Cualquier cartera conectada",
  },
  {
    title: "Aprobar KYC",
    detail: "Registrar la identidad de un inversor. El claim lo confirma su cartera",
    href: "/admin/kyc",
    zone: "admin",
    permission: "canManageIdentities",
    openedBy: "Administrador o propietario",
  },
  {
    title: "Crear distribuciones",
    detail: "Armar un reparto que ven todos los inversores",
    href: "/admin/distributions",
    zone: "admin",
    permission: "canCreateDistribution",
    openedBy: "Gestor de distribuciones, administrador o propietario",
  },
  {
    title: "Crear desbloqueos",
    detail: "Definir el vesting de un inversor",
    href: "/admin/vesting",
    zone: "admin",
    permission: "canCreateVesting",
    openedBy: "Gestor de vesting, administrador o propietario",
  },
  {
    title: "Gestionar clases",
    detail: "Registrar clases para todos los inversores",
    href: "/admin/classes",
    zone: "admin",
    permission: "canManageClasses",
    openedBy: "Administrador o propietario",
  },
  {
    title: "Cumplimiento",
    detail: "Reglas que aplican a todas las carteras",
    href: "/admin/compliance",
    zone: "admin",
    permission: "canManageCompliance",
    openedBy: "Administrador o propietario",
  },
];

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
