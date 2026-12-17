/**
 * @title Componente Estado de Desbloqueo
 * @dev Mostrar cronogramas de desbloqueo y progreso de desbloqueo
 */

"use client";

import { useEffect, useState } from "react";
import { useWeb3 } from "@/hooks/useWeb3";
import { formatBalance, formatDate, formatPercent } from "@/utils/formatting";
import { VestingInfo } from "@/types/contracts";

export function VestingStatus() {
  const { user, provider, signer, contracts } = useWeb3();
  const [vestingInfo, setVestingInfo] = useState<VestingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!provider || !user.isConnected || !contracts || !user.address) {
      setLoading(false);
      return;
    }

    loadVestingInfo();
  }, [provider, user.isConnected, contracts, user.address]);

  const loadVestingInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      setVestingInfo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar información de desbloqueo");
    } finally {
      setLoading(false);
    }
  };

  if (!user.isConnected) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="card-clean text-center py-16">
            <h1 className="text-4xl font-poppins font-bold mb-4">Cronograma de Desbloqueo</h1>
            <p className="text-primary-500">Por favor conecta tu billetera para ver información de desbloqueo</p>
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
          <h1 className="text-4xl font-poppins font-bold mb-2">Cronograma de Desbloqueo</h1>
          <p className="text-primary-500">
            Datos de esta cartera. Crear un cronograma nuevo es una acción de administración.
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
          <div className="space-y-6">
            <div className="card-clean animate-pulse h-40"></div>
          </div>
        ) : !vestingInfo ? (
          <div className="card-clean text-center py-16">
            <p className="text-primary-500">Sin cronogramas de desbloqueo activos</p>
            <p className="text-primary-400 text-sm mt-2">Tu información de desbloqueo aparecerá aquí una vez activada</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tarjetas de Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <OverviewCard label="Monto Total" value={formatBalance(vestingInfo.totalAmount)} color="primary" />
              <OverviewCard label="Desbloqueado" value={formatBalance(vestingInfo.unlockedAmount)} color="green" />
              <OverviewCard label="Bloqueado" value={formatBalance(vestingInfo.lockedAmount)} color="orange" />
              <OverviewCard label="% Desbloqueo" value={formatPercent(vestingInfo.unlockPercentage)} color="purple" />
            </div>

            {/* Sección de Progreso */}
            <div className="card-clean">
              <h2 className="text-xl font-poppins font-bold mb-6 text-foreground">Progreso de Desbloqueo</h2>

              {/* Barra de Progreso */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-semibold text-primary-600">Progreso de Desbloqueo</span>
                  <span className="font-bold text-foreground">{formatPercent(vestingInfo.unlockPercentage)}</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-primary-800 to-primary-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${vestingInfo.unlockPercentage}%` }}
                  ></div>
                </div>
              </div>

              {/* Timeline */}
              <div className="bg-primary-50 rounded-custom p-4 space-y-3">
                <div className="flex justify-between">
                  <div>
                    <p className="text-xs text-primary-600 font-semibold mb-1">Desbloqueo Finaliza</p>
                    <p className="text-lg font-bold text-foreground">{formatDate(BigInt(vestingInfo.endTime.getTime() / 1000))}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-primary-600 font-semibold mb-1">Estado</p>
                    <p className={`text-lg font-bold ${vestingInfo.isComplete ? "text-green-600" : "text-primary-600"}`}>
                      {vestingInfo.isComplete ? "✓ Completado" : "En Progreso"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Desglose Detallado */}
            <div className="card-clean">
              <h2 className="text-xl font-poppins font-bold mb-6 text-foreground">Desglose de Tokens</h2>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-4 bg-green-50 rounded-custom border border-green-200">
                  <div>
                    <p className="text-xs text-green-700 font-semibold mb-1">Tokens Desbloqueados</p>
                    <p className="text-xl font-bold text-green-700">{formatBalance(vestingInfo.unlockedAmount)}</p>
                  </div>
                  <div className="text-right text-sm text-green-600">
                    <p className="font-semibold">Disponible</p>
                    <p className="text-xs">Puedes reclamar o transferir</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-orange-50 rounded-custom border border-orange-200">
                  <div>
                    <p className="text-xs text-orange-700 font-semibold mb-1">Tokens Bloqueados</p>
                    <p className="text-xl font-bold text-orange-700">{formatBalance(vestingInfo.lockedAmount)}</p>
                  </div>
                  <div className="text-right text-sm text-orange-600">
                    <p className="font-semibold">En Desbloqueo</p>
                    <p className="text-xs">{formatDate(BigInt(vestingInfo.endTime.getTime() / 1000))}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-primary-50 rounded-custom border border-primary-200">
                  <div>
                    <p className="text-xs text-primary-700 font-semibold mb-1">Asignación Total</p>
                    <p className="text-xl font-bold text-primary-800">{formatBalance(vestingInfo.totalAmount)}</p>
                  </div>
                  <div className="text-right text-sm text-primary-600">
                    <p className="font-semibold">Cobertura 100%</p>
                    <p className="text-xs">Desde distribución</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Info de Tipos de Desbloqueo */}
            <div className="card-clean border-l-4 border-l-primary-800 bg-primary-50">
              <h3 className="font-poppins font-bold text-foreground mb-3">Tipos de Cronograma de Desbloqueo</h3>
              <div className="space-y-3 text-sm text-primary-700">
                <div className="p-3 bg-white rounded-custom border border-primary-200">
                  <p className="font-semibold text-foreground mb-1">LINEAL</p>
                  <p>Los tokens se desbloquean uniformemente durante el período de desbloqueo</p>
                </div>
                <div className="p-3 bg-white rounded-custom border border-primary-200">
                  <p className="font-semibold text-foreground mb-1">ACANTILADO</p>
                  <p>Todos los tokens se desbloquean de una vez después de un período de acantilado</p>
                </div>
                <div className="p-3 bg-white rounded-custom border border-primary-200">
                  <p className="font-semibold text-foreground mb-1">GRADUADO</p>
                  <p>Los tokens se desbloquean en múltiples hitos con diferentes tasas</p>
                </div>
              </div>
            </div>

            {/* Sección de Ayuda */}
            <div className="card-clean border-l-4 border-l-green-600 bg-green-50">
              <h3 className="font-poppins font-bold text-foreground mb-3">¿Cómo Funciona el Desbloqueo?</h3>
              <ul className="space-y-2 text-sm text-green-700">
                <li>• Los tokens bloqueados se mantienen en depósito durante el período de desbloqueo</li>
                <li>• Conforme avanzas en el desbloqueo, los tokens bloqueados se vuelven disponibles</li>
                <li>• Puedes reclamar tokens desbloqueados en cualquier momento</li>
                <li>• Los tokens congelados (cumplimiento) no pueden reclamarse hasta desbloquearse</li>
                <li>• La fecha de finalización del desbloqueo muestra cuándo estarán todos disponibles</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Componente de Tarjeta de Overview
 */
interface OverviewCardProps {
  label: string;
  value: string;
  color: "primary" | "green" | "orange" | "purple";
}

function OverviewCard({ label, value, color }: OverviewCardProps) {
  const colorMap = {
    primary: "bg-primary-50 border-primary-200 text-primary-800",
    green: "bg-green-50 border-green-200 text-green-800",
    orange: "bg-orange-50 border-orange-200 text-orange-800",
    purple: "bg-purple-50 border-purple-200 text-purple-800",
  };

  return (
    <div className={`${colorMap[color]} backdrop-blur border rounded-custom p-4`}>
      <p className="text-xs font-semibold text-opacity-70 mb-2">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
