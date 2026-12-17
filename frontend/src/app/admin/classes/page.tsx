/**
 * @title Admin Classes
 * @dev Manage investment classes
 */

"use client";

import { RoleGuard } from "@/components/RoleGuard";

export default function AdminClassesPage() {
  return (
    <RoleGuard requiredPermissions={["canManageClasses"]}>
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <h1 className="text-4xl font-poppins font-bold mb-2">Gestión de Clases</h1>
          <p className="text-primary-500 mb-8">
            Crear y administrar diferentes clases de tokens para inversores
          </p>

          <div className="card-clean text-center py-12">
            <p className="text-primary-600 font-semibold mb-2">🚧 En construcción</p>
            <p className="text-primary-500">
              Esta sección para gestionar clases de inversión estará disponible próximamente
            </p>
          </div>
        </div>
      </div>
    </RoleGuard>
  );
}
