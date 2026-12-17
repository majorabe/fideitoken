/**
 * @title RoleGuard Component
 * @dev Protect routes based on roles and permissions
 */

"use client";

import { ReactNode } from "react";
import { useRole } from "@/contexts/RoleContext";
import { ROLE_LABELS, UserPermissions, UserRole } from "@/types/roles";

interface RoleGuardProps {
  children: ReactNode;
  requiredRoles?: UserRole[];
  requiredPermissions?: (keyof UserPermissions)[];
  fallback?: ReactNode;
  requireAdmin?: boolean;
  requireOwner?: boolean;
}

export function RoleGuard({
  children,
  requiredRoles = [],
  requiredPermissions = [],
  fallback,
  requireAdmin = false,
  requireOwner = false,
}: RoleGuardProps) {
  const role = useRole();

  // Show loading state
  if (role.isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block mb-4">
            <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
          </div>
          <p className="text-primary-600 font-semibold">Verificando permisos...</p>
        </div>
      </div>
    );
  }

  // Check owner requirement
  if (requireOwner && !role.isOwner) {
    return (
      fallback || (
        <div className="min-h-screen bg-background text-foreground">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="card-clean text-center py-16">
              <h1 className="text-4xl font-poppins font-bold mb-4 text-red-600">
                Acceso Denegado
              </h1>
              <p className="text-primary-500 mb-2">
                Esta sección requiere permisos de Propietario
              </p>
              <p className="text-primary-400 text-sm">
                Por favor contacta al administrador si crees que esto es un error
              </p>
            </div>
          </div>
        </div>
      )
    );
  }

  // Check admin requirement
  if (requireAdmin && !role.isAdmin && !role.isOwner) {
    return (
      fallback || (
        <div className="min-h-screen bg-background text-foreground">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="card-clean text-center py-16">
              <h1 className="text-4xl font-poppins font-bold mb-4 text-red-600">
                Acceso Denegado
              </h1>
              <p className="text-primary-500 mb-2">
                Esta sección requiere permisos de Administrador
              </p>
              <p className="text-primary-400 text-sm">
                Por favor contacta al administrador si crees que esto es un error
              </p>
            </div>
          </div>
        </div>
      )
    );
  }

  // Check specific role requirements
  if (requiredRoles.length > 0) {
    const hasRequiredRole =
      role.isOwner || // Owner has all roles
      requiredRoles.includes(role.role) ||
      (role.isAdmin && requiredRoles.includes(UserRole.ADMIN));

    if (!hasRequiredRole) {
      return (
        fallback || (
          <div className="min-h-screen bg-background text-foreground">
            <div className="max-w-6xl mx-auto px-6 py-16">
              <div className="card-clean text-center py-16">
                <h1 className="text-4xl font-poppins font-bold mb-4 text-red-600">
                  Acceso Denegado
                </h1>
                <p className="text-primary-500 mb-2">
                  No tienes el rol requerido para acceder a esta sección
                </p>
                <p className="text-primary-400 text-sm">
                  Tu rol actual: {ROLE_LABELS[role.role]}
                </p>
              </div>
            </div>
          </div>
        )
      );
    }
  }

  // Check permission requirements
  if (requiredPermissions.length > 0) {
    const hasAllPermissions = requiredPermissions.every(
      (perm) => role.permissions[perm]
    );

    if (!hasAllPermissions) {
      return (
        fallback || (
          <div className="min-h-screen bg-background text-foreground">
            <div className="max-w-6xl mx-auto px-6 py-16">
              <div className="card-clean text-center py-16">
                <h1 className="text-4xl font-poppins font-bold mb-4 text-red-600">
                  Acceso Denegado
                </h1>
                <p className="text-primary-500 mb-2">
                  No tienes los permisos necesarios para acceder a esta sección
                </p>
                <p className="text-primary-400 text-sm">
                  Contacta al administrador si crees que esto es un error
                </p>
              </div>
            </div>
          </div>
        )
      );
    }
  }

  // All checks passed
  return <>{children}</>;
}

/**
 * Conditional render based on role
 * Shows children if condition is met, otherwise shows fallback
 */
interface ConditionalRenderProps {
  condition: boolean;
  children: ReactNode;
  fallback?: ReactNode;
}

export function ConditionalRender({
  condition,
  children,
  fallback = null,
}: ConditionalRenderProps) {
  return condition ? <>{children}</> : <>{fallback}</>;
}

/**
 * Show only to admins and owners
 */
interface AdminOnlyProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function AdminOnly({ children, fallback = null }: AdminOnlyProps) {
  const role = useRole();
  return role.isAdmin || role.isOwner ? <>{children}</> : <>{fallback}</>;
}

/**
 * Show only to owners
 */
interface OwnerOnlyProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function OwnerOnly({ children, fallback = null }: OwnerOnlyProps) {
  const role = useRole();
  return role.isOwner ? <>{children}</> : <>{fallback}</>;
}

/**
 * Show only if user has specific permission
 */
interface PermissionGuardProps {
  permission: keyof UserPermissions;
  children: ReactNode;
  fallback?: ReactNode;
}

export function PermissionGuard({
  permission,
  children,
  fallback = null,
}: PermissionGuardProps) {
  const role = useRole();
  const hasPermission = role.permissions[permission];
  return hasPermission ? <>{children}</> : <>{fallback}</>;
}
