/**
 * @title Admin Dashboard
 * @dev Main admin panel
 */

"use client";

import { RoleGuard } from "@/components/RoleGuard";
import Link from "next/link";

export default function AdminPage() {
  return (
    <RoleGuard requireAdmin>
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 py-12">
          {/* Encabezado */}
          <div className="mb-8">
            <h1 className="text-4xl font-poppins font-bold mb-2">Panel de Administración</h1>
            <p className="text-primary-500">
              Estas pantallas cambian datos de todos los inversores. Lo de una cartera está en
              Distribuciones, Desbloqueo y Clases del inicio.
            </p>
          </div>

          {/* Grid de Opciones Admin */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Card Distribuciones */}
            <Link href="/admin/distributions">
              <div className="card-clean hover:shadow-lg transition-shadow cursor-pointer group">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                    <span className="text-2xl">📊</span>
                  </div>
                  <span className="text-blue-600 font-semibold text-sm">Administrar</span>
                </div>
                <h3 className="text-xl font-poppins font-bold text-foreground mb-2">
                  Distribuciones
                </h3>
                <p className="text-primary-500 text-sm mb-4">
                  Crear y gestionar distribuciones de tokens pro-rata para inversores
                </p>
                <div className="pt-4 border-t border-primary-200 text-primary-600 text-sm font-semibold group-hover:text-primary-700">
                  Ir al Gestor →
                </div>
              </div>
            </Link>

            {/* Card Desbloqueos */}
            <Link href="/admin/vesting">
              <div className="card-clean hover:shadow-lg transition-shadow cursor-pointer group">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                    <span className="text-2xl">⏰</span>
                  </div>
                  <span className="text-purple-600 font-semibold text-sm">Administrar</span>
                </div>
                <h3 className="text-xl font-poppins font-bold text-foreground mb-2">
                  Cronogramas de Desbloqueo
                </h3>
                <p className="text-primary-500 text-sm mb-4">
                  Configurar cronogramas lineales, acantilado y graduados para desbloqueo de tokens
                </p>
                <div className="pt-4 border-t border-primary-200 text-primary-600 text-sm font-semibold group-hover:text-primary-700">
                  Ir al Gestor →
                </div>
              </div>
            </Link>

            {/* Card Clases */}
            <Link href="/admin/classes">
              <div className="card-clean hover:shadow-lg transition-shadow cursor-pointer group">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center group-hover:bg-green-200 transition-colors">
                    <span className="text-2xl">📋</span>
                  </div>
                  <span className="text-green-600 font-semibold text-sm">Administrar</span>
                </div>
                <h3 className="text-xl font-poppins font-bold text-foreground mb-2">
                  Clases de Inversión
                </h3>
                <p className="text-primary-500 text-sm mb-4">
                  Crear y administrar diferentes clases de tokens para inversores
                </p>
                <div className="pt-4 border-t border-primary-200 text-primary-600 text-sm font-semibold group-hover:text-primary-700">
                  Ir al Gestor →
                </div>
              </div>
            </Link>

            {/* Card Cumplimiento */}
            <Link href="/admin/compliance">
              <div className="card-clean hover:shadow-lg transition-shadow cursor-pointer group">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center group-hover:bg-orange-200 transition-colors">
                    <span className="text-2xl">🛡️</span>
                  </div>
                  <span className="text-orange-600 font-semibold text-sm">Administrar</span>
                </div>
                <h3 className="text-xl font-poppins font-bold text-foreground mb-2">
                  Cumplimiento Normativo
                </h3>
                <p className="text-primary-500 text-sm mb-4">
                  Configurar reglas de cumplimiento y congelamiento de identidades
                </p>
                <div className="pt-4 border-t border-primary-200 text-primary-600 text-sm font-semibold group-hover:text-primary-700">
                  Ir al Gestor →
                </div>
              </div>
            </Link>
          </div>

          {/* Información de Ayuda */}
          <div className="card-clean border-l-4 border-l-primary-800 bg-primary-50">
            <h3 className="font-poppins font-bold text-foreground mb-3">
              ¿Qué puedes hacer aquí?
            </h3>
            <ul className="space-y-2 text-sm text-primary-700">
              <li>
                • <strong>Distribuciones</strong>: Crear distribuciones de cash/tokens a inversores con
                cálculo pro-rata automático
              </li>
              <li>
                • <strong>Desbloqueos</strong>: Configurar cronogramas de vesting personalizados por
                inversor o clase
              </li>
              <li>
                • <strong>Clases</strong>: Organizar inversores en clases con permisos y restricciones
                diferentes
              </li>
              <li>
                • <strong>Cumplimiento</strong>: Establecer reglas de transferencia y congelamientos por
                identidad
              </li>
            </ul>
          </div>
        </div>
      </div>
    </RoleGuard>
  );
}
