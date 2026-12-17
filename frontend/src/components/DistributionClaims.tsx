/**
 * @title Componente Reclamaciones de Distribuciones
 * @dev Interfaz para que inversores vean y reclamen distribuciones de tokens
 */

"use client";

import { useEffect, useState } from "react";
import { useWeb3 } from "@/hooks/useWeb3";
import { formatBalance, formatUSDC, formatDate } from "@/utils/formatting";
import { DistributionInfo } from "@/types/contracts";

export function DistributionClaims() {
  const { user, provider, signer, contracts } = useWeb3();
  const [distributions, setDistributions] = useState<DistributionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<BigInt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!provider || !user.isConnected || !contracts) {
      setLoading(false);
      return;
    }

    loadDistributions();
  }, [provider, user.isConnected, contracts, user.address]);

  const loadDistributions = async () => {
    try {
      setLoading(true);
      setError(null);
      setDistributions([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar distribuciones");
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async (distributionId: BigInt) => {
    if (!signer || !contracts) return;

    try {
      setClaimingId(distributionId);
      setError(null);
      console.log(`Reclamando distribución ${distributionId}`);
      await loadDistributions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al reclamar distribución");
    } finally {
      setClaimingId(null);
    }
  };

  if (!user.isConnected) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="card-clean text-center py-16">
            <h1 className="text-4xl font-poppins font-bold mb-4">Reclamaciones de Distribuciones</h1>
            <p className="text-primary-500">Por favor conecta tu billetera para ver y reclamar distribuciones</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Encabezado */}
        <div className="mb-8">
          <h1 className="text-4xl font-poppins font-bold mb-2">Reclamaciones de Distribuciones</h1>
          <p className="text-primary-500">
            Datos de esta cartera: ver y reclamar tu parte. Crear un reparto está en administración.
          </p>
        </div>

        {/* Mensaje de Error */}
        {error && (
          <div className="bg-red-50 border-l-4 border-l-red-500 rounded-custom p-4 mb-6">
            <p className="text-red-700 text-sm font-semibold">{error}</p>
          </div>
        )}

        {/* Estado de Carga */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card-clean animate-pulse">
                <div className="h-6 bg-secondary rounded mb-4 w-1/3"></div>
                <div className="h-4 bg-secondary rounded mb-2 w-2/3"></div>
              </div>
            ))}
          </div>
        ) : distributions.length === 0 ? (
          <div className="card-clean text-center py-12">
            <p className="text-primary-500">Sin distribuciones activas aún</p>
          </div>
        ) : (
          <div className="space-y-4">
            {distributions.map((dist) => (
              <div key={dist.id.toString()} className="card-clean">
                {/* Encabezado de Distribución */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-poppins font-bold text-foreground">{dist.name}</h3>
                    <p className="text-sm text-primary-500">Distribución #{dist.id.toString()}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-custom text-sm font-semibold ${getStatusColor(dist.status)}`}>
                    {getStatusLabel(dist.status)}
                  </div>
                </div>

                {/* Grid de Detalles */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Monto Total</p>
                    <p className="text-lg font-bold text-foreground">{formatUSDC(dist.totalAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Distribuido</p>
                    <p className="text-lg font-bold text-foreground">{formatUSDC(dist.distributedAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Tu Reclamación</p>
                    <p className="text-lg font-bold text-primary-800">{formatUSDC(dist.userClaimAmount)} USDC</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Estado</p>
                    <p className="text-lg font-bold text-foreground">{dist.hasClaimedUser ? "✓ Reclamado" : "Pendiente"}</p>
                  </div>
                </div>

                {/* Botón Reclamar */}
                {!dist.hasClaimedUser && dist.status === "ACTIVE" && dist.userClaimAmount > 0n && (
                  <button
                    onClick={() => handleClaim(dist.id)}
                    disabled={claimingId === dist.id}
                    className="btn-primary w-full"
                  >
                    {claimingId === dist.id ? "Procesando..." : "Reclamar Distribución"}
                  </button>
                )}

                {dist.hasClaimedUser && (
                  <div className="w-full py-3 rounded-custom font-semibold text-center bg-primary-50 text-primary-800 border border-primary-200">
                    Ya Reclamado
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tarjeta de Información */}
        <div className="mt-8 card-clean border-l-4 border-l-primary-800 bg-primary-50">
          <h3 className="font-poppins font-bold text-foreground mb-3">¿Cómo Funciona la Distribución Pro-Rata?</h3>
          <ul className="space-y-2 text-sm text-primary-700">
            <li>• Tu monto de reclamación se calcula como: (Distribución Total × Tu Balance) ÷ Suministro Total</li>
            <li>• Las distribuciones respetan los tokens congelados de los módulos de cumplimiento</li>
            <li>• Solo puedes reclamar una vez por distribución</li>
            <li>• Las reclamaciones deben hacerse dentro del período de reclamación especificado</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-800",
    ACTIVE: "bg-green-100 text-green-800",
    COMPLETED: "bg-primary-100 text-primary-800",
    CANCELLED: "bg-red-100 text-red-800",
  };
  return colors[status] || colors.PENDING;
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    PENDING: "PENDIENTE",
    ACTIVE: "ACTIVO",
    COMPLETED: "COMPLETADO",
    CANCELLED: "CANCELADO",
  };
  return labels[status] || status;
}
