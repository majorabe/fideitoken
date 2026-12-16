/**
 * @title Componente Dashboard
 * @dev Panel principal mostrando estado de billetera y acceso a features
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWeb3 } from "@/hooks/useWeb3";
import { useRole } from "@/contexts/RoleContext";
import { formatAddress, formatBalance } from "@/utils/formatting";

export function Dashboard() {
  const { user, provider, contracts, connectWallet } = useWeb3();
  const roleState = useRole();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false);
  }, [contracts]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Contenido Principal */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Sección Hero */}
        <div className="mb-16">
          <h1 className="text-4xl md:text-5xl font-poppins font-bold mb-4 text-foreground">
            Bienvenido a <span className="bg-gradient-to-r from-primary-800 to-primary-600 bg-clip-text text-transparent">FideiToken</span>
          </h1>
          <p className="text-lg text-primary-500 font-dm-sans max-w-2xl">
            Gestiona distribuciones de tokens, cronogramas de desbloqueo y clases de inversión
            con nuestra plataforma segura y compliant ERC-3643.
          </p>
        </div>

        {/* Sección de Estado */}
        {user.isConnected && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {/* Tarjeta de Cuenta */}
            <div className="card-clean">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary-100 rounded-custom flex items-center justify-center">
                  <span className="text-primary-800 text-lg">👤</span>
                </div>
                <h3 className="font-poppins font-bold text-foreground">Cuenta</h3>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-primary-500 mb-1">Dirección</p>
                  <p className="font-mono text-sm font-semibold text-foreground">{formatAddress(user.address!)}</p>
                </div>
                <div>
                  <p className="text-sm text-primary-500 mb-1">Saldo (ETH)</p>
                  <p className="text-2xl font-bold text-primary-800">{formatBalance(user.balance)}</p>
                </div>
                {!roleState.isLoading && (
                  <div>
                    <p className="text-sm text-primary-500 mb-1">Rol</p>
                    <p className="text-sm font-semibold text-foreground capitalize">
                      {roleState.role === 0 ? "Usuario" : 
                       roleState.role === 1 ? "Gestor Distribuciones" :
                       roleState.role === 2 ? "Gestor Vesting" :
                       roleState.role === 3 ? "Administrador" :
                       "Propietario"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Tarjeta de Red */}
            <div className="card-clean">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary-100 rounded-custom flex items-center justify-center">
                  <span className="text-primary-800 text-lg">🌐</span>
                </div>
                <h3 className="font-poppins font-bold text-foreground">Red</h3>
              </div>
              <div className="space-y-3">
                {user.chainId === 31337 ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-sm font-semibold text-foreground">Anvil Local</span>
                    </div>
                    <p className="text-xs text-primary-500">ID de Cadena: 31337</p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                      <span className="text-sm font-semibold text-foreground">Cadena {user.chainId}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Tarjeta de Estado */}
            <div className="card-clean">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary-100 rounded-custom flex items-center justify-center">
                  <span className="text-primary-800 text-lg">✓</span>
                </div>
                <h3 className="font-poppins font-bold text-foreground">Estado</h3>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <span className="text-sm text-foreground">Conectado</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <span className="text-sm text-foreground">Proveedor Activo</span>
                </div>
                {contracts && (
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span className="text-sm text-foreground">Contratos Cargados</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Estado sin Conectar */}
        {!user.isConnected && (
          <div className="card-clean text-center py-16 mb-12">
            <div className="text-5xl mb-4">🔐</div>
            <h2 className="text-2xl font-poppins font-bold mb-3 text-foreground">Conecta tu Billetera</h2>
            <p className="text-primary-500 mb-6 max-w-md mx-auto">
              Conecta MetaMask para acceder a todas las características de FideiToken e interactuar
              con tus distribuciones y cronogramas de desbloqueo.
            </p>
            <button onClick={connectWallet} className="btn-primary">
              Conectar MetaMask
            </button>
          </div>
        )}

        {/* Sección de Contratos */}
        {contracts && (
          <div className="mb-12">
            <h2 className="text-2xl font-poppins font-bold mb-6 text-foreground">Contratos Desplegados</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(contracts).map(([name, address]) => (
                <div key={name} className="card-clean">
                  <p className="text-xs uppercase text-primary-600 font-semibold mb-2 font-poppins">
                    {name.replace(/([A-Z])/g, " $1").trim()}
                  </p>
                  <p className="font-mono text-sm text-primary-800 break-all">{address}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Grid de Características - Inversores */}
        {user.isConnected && !roleState.isAdmin && (
          <div className="mb-12">
            <h2 className="text-2xl font-poppins font-bold mb-6 text-foreground">Mi Panel de Inversión</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <FeatureCardLink
                title="Distribuciones"
                description="Ver y reclamar distribuciones"
                icon="📊"
                href="/distributions"
              />
              <FeatureCardLink
                title="Cronograma de Desbloqueo"
                description="Seguir progreso de desbloqueo"
                icon="⏳"
                href="/vesting"
              />
              <FeatureCardLink
                title="Clases de Inversión"
                description="Explorar clases disponibles"
                icon="🏦"
                href="/classes"
              />
            </div>
          </div>
        )}

        {/* Grid de Características - Admin */}
        {user.isConnected && roleState.isAdmin && (
          <div className="mb-12">
            <h2 className="text-2xl font-poppins font-bold mb-6 text-foreground">Panel de Administración</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <FeatureCardLink
                title="Gestionar Distribuciones"
                description="Crear distribuciones"
                icon="📊"
                href="/admin/distributions"
              />
              <FeatureCardLink
                title="Gestionar Desbloqueos"
                description="Configurar vesting"
                icon="⏰"
                href="/admin/vesting"
              />
              <FeatureCardLink
                title="Gestionar Clases"
                description="Administrar clases"
                icon="🏛️"
                href="/admin/classes"
              />
              <FeatureCardLink
                title="Cumplimiento"
                description="Reglas normativas"
                icon="🛡️"
                href="/admin/compliance"
              />
            </div>
          </div>
        )}

        {/* Sección de Información */}
        <div className="card-clean border-l-4 border-l-primary-800 bg-primary-50">
          <h3 className="font-poppins font-bold text-foreground mb-3">Acerca de ERC-3643</h3>
          <p className="text-sm text-primary-700 mb-3">
            FideiToken implementa el estándar de token de seguridad ERC-3643, proporcionando una plataforma
            compliant y segura para gestionar activos tokenizados con controles de cumplimiento incorporados.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="font-semibold text-foreground">Arquitectura</p>
              <p className="text-primary-600">de 4 Capas</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Controles</p>
              <p className="text-primary-600">de Cumplimiento</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Distribución</p>
              <p className="text-primary-600">Pro-Rata</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Múltiples</p>
              <p className="text-primary-600">Tipos de Desbloqueo</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-secondary mt-16 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center text-sm text-primary-500">
          <p>FideiToken © 2024 | Plataforma de Token de Seguridad ERC-3643</p>
          <p className="mt-2 text-xs text-primary-400">Conectado a Red Local Anvil (31337)</p>
        </div>
      </footer>
    </div>
  );
}

/**
 * Componente de Tarjeta de Características Enlazable
 */
interface FeatureCardLinkProps {
  title: string;
  description: string;
  icon: string;
  href: string;
}

function FeatureCardLink({ title, description, icon, href }: FeatureCardLinkProps) {
  return (
    <Link href={href}>
      <div className="card-clean hover:shadow-lg transition-shadow cursor-pointer group h-full">
        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">{icon}</div>
        <h3 className="font-poppins font-bold text-foreground mb-1 group-hover:text-primary-600 transition-colors">
          {title}
        </h3>
        <p className="text-sm text-primary-500 mb-3">{description}</p>
        <div className="text-xs text-primary-600 font-semibold group-hover:text-primary-700">
          Acceder →
        </div>
      </div>
    </Link>
  );
}
