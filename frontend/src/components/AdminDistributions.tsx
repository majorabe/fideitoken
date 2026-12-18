/**
 * @title Componente Gestor de Distribuciones Admin
 * @dev Interfaz para administradores crear y gestionar distribuciones de tokens
 */

"use client";

import { useEffect, useState } from "react";
import { useWeb3 } from "@/hooks/useWeb3";
import { formatBalance, formatUSDC, formatDate, shortAddress } from "@/utils/formatting";
import { DistributionInfo } from "@/types/contracts";

export function AdminDistributions({ token }: { token?: string }) {
  const { user, provider, signer, contracts } = useWeb3();
  const [distributions, setDistributions] = useState<DistributionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    totalAmount: "",
    tokenContracts: token ?? "",
  });

  useEffect(() => {
    if (!provider || !user.isConnected || !contracts) {
      setLoading(false);
      return;
    }

    loadDistributions();
  }, [provider, user.isConnected, contracts]);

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

  const handleCreateDistribution = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!signer || !contracts) return;

    try {
      setError(null);
      console.log("Creando distribución:", { ...formData, tokenContracts: token ?? formData.tokenContracts });
      setFormData({ name: "", totalAmount: "", tokenContracts: token ?? "" });
      setShowCreateForm(false);
      await loadDistributions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear distribución");
    }
  };

  if (!user.isConnected) {
    if (token) {
      return (
        <div className="card-clean">
          <h2 className="font-poppins text-xl font-bold">Distribuciones</h2>
          <p className="mt-2 font-mono text-sm text-slate-600" title={token}>{shortAddress(token)}</p>
          <p className="mt-4 text-slate-700">Conectá la cuenta 1 para crear una distribución de este fideicomiso.</p>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="card-clean text-center py-16">
            <h1 className="text-4xl font-poppins font-bold mb-4">Distribuciones Admin</h1>
            <p className="text-primary-500">Por favor conecta tu billetera para gestionar distribuciones</p>
          </div>
        </div>
      </div>
    );
  }

  const marco = token ? "" : "min-h-screen bg-background text-foreground";
  const contenido = token ? "" : "max-w-6xl mx-auto px-6 py-12";

  return (
    <div className={marco}>
      <div className={contenido}>
        <div className="flex justify-between items-center mb-8">
          <div>
            {token ? (
              <>
                <h2 className="font-poppins text-xl font-bold">Distribuciones de este fideicomiso</h2>
                <p className="mt-1 font-mono text-sm text-slate-600" title={token}>{shortAddress(token)}</p>
              </>
            ) : (
              <>
                <h1 className="text-4xl font-poppins font-bold mb-2">Gestor de Distribuciones</h1>
                <p className="text-primary-500">Crear y gestionar distribuciones de tokens</p>
              </>
            )}
          </div>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="btn-primary"
          >
            {showCreateForm ? "Cancelar" : "+ Crear Distribución"}
          </button>
        </div>

        {/* Mensaje de Error */}
        {error && (
          <div className="bg-red-50 border-l-4 border-l-red-500 rounded-custom p-4 mb-6">
            <p className="text-red-700 text-sm font-semibold">{error}</p>
          </div>
        )}

        {/* Formulario Crear */}
        {showCreateForm && (
          <div className="card-clean mb-8">
            <h2 className="text-xl font-poppins font-bold mb-6 text-foreground">Crear Nueva Distribución</h2>

            <form onSubmit={handleCreateDistribution} className="space-y-6">
              <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
              <div>
                <label className="obligatorio block text-sm font-semibold text-foreground mb-2">Nombre de Distribución</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ej. Dividendo Q4 2024"
                  required
                />
              </div>

              {/* Monto Total */}
              <div>
                <label className="obligatorio block text-sm font-semibold text-foreground mb-2">Monto Total (USDC)</label>
                <input
                  type="number"
                  value={formData.totalAmount}
                  onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                  placeholder="1000"
                  step="0.01"
                  required
                />
              </div>

              {/* Direcciones de Contratos */}
              <div>
                <label className="obligatorio block text-sm font-semibold text-foreground mb-2">
                  {token ? "Token de este fideicomiso" : "Direcciones de Contratos de Token (separadas por coma)"}
                </label>
                <textarea
                  value={token ?? formData.tokenContracts}
                  onChange={(e) => setFormData({ ...formData, tokenContracts: e.target.value })}
                  placeholder="0x1234..., 0x5678..."
                  rows={token ? 2 : 3}
                  readOnly={Boolean(token)}
                  required
                />
              </div>

              {/* Botón Enviar */}
              <button type="submit" className="btn-primary w-full">
                Crear Distribución
              </button>
            </form>
          </div>
        )}

        {/* Listado de Distribuciones */}
        <div>
          <h2 className="text-2xl font-poppins font-bold mb-6 text-foreground">Distribuciones Activas</h2>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card-clean animate-pulse">
                  <div className="h-6 bg-secondary rounded mb-4 w-1/3"></div>
                </div>
              ))}
            </div>
          ) : distributions.length === 0 ? (
            <div className="card-clean text-center py-12">
              <p className="text-primary-500">Sin distribuciones creadas aún</p>
              <p className="text-primary-400 text-sm mt-2">Haz clic en "Crear Distribución" para comenzar</p>
            </div>
          ) : (
            <div className="space-y-4">
              {distributions.map((dist) => (
                <DistributionRow key={dist.id.toString()} distribution={dist} onRefresh={loadDistributions} />
              ))}
            </div>
          )}
        </div>

        {/* Sección de Ayuda */}
        <div className="mt-12 card-clean border-l-4 border-l-primary-800 bg-primary-50">
          <h3 className="font-poppins font-bold text-foreground mb-3">Ciclo de Vida de Distribuciones</h3>
          <div className="space-y-3 text-sm text-primary-700">
            <div>
              <p className="font-semibold mb-1">1. Crear Distribución</p>
              <p>Especificar nombre, monto total y contratos de tokens a incluir</p>
            </div>
            <div>
              <p className="font-semibold mb-1">2. Iniciar Distribución</p>
              <p>Activar la distribución y establecer la duración de reclamación</p>
            </div>
            <div>
              <p className="font-semibold mb-1">3. Inversores Reclaman</p>
              <p>Los usuarios reclaman su parte pro-rata durante la ventana de reclamación</p>
            </div>
            <div>
              <p className="font-semibold mb-1">4. Completar Distribución</p>
              <p>Finalizar la distribución y manejar cualquier token no reclamado</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DistributionRowProps {
  distribution: DistributionInfo;
  onRefresh: () => void;
}

function DistributionRow({ distribution, onRefresh }: DistributionRowProps) {
  const { signer, contracts } = useWeb3();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStartDistribution = async () => {
    if (!signer || !contracts) return;

    try {
      setIsUpdating(true);
      console.log("Iniciando distribución:", distribution.id.toString());
      await onRefresh();
    } catch (err) {
      console.error("Error al iniciar distribución:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCompleteDistribution = async () => {
    if (!signer || !contracts) return;

    try {
      setIsUpdating(true);
      console.log("Completando distribución:", distribution.id.toString());
      await onRefresh();
    } catch (err) {
      console.error("Error al completar distribución:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="card-clean">
      {/* Encabezado */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-poppins font-bold text-foreground">{distribution.name}</h3>
          <p className="text-sm text-primary-500">Distribución #{distribution.id.toString()}</p>
        </div>
        <div className={`px-3 py-1 rounded-custom text-sm font-semibold ${getStatusColor(distribution.status)}`}>
          {getStatusLabel(distribution.status)}
        </div>
      </div>

      {/* Grid de Estadísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div>
          <p className="text-xs text-primary-600 font-semibold mb-1">Monto Total</p>
          <p className="text-lg font-bold text-foreground">{formatUSDC(distribution.totalAmount)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-primary-600 font-semibold mb-1">Distribuido</p>
          <p className="text-lg font-bold text-foreground">{formatUSDC(distribution.distributedAmount)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-primary-600 font-semibold mb-1">Restante</p>
          <p className="text-lg font-bold text-primary-600">{formatUSDC(distribution.remainingAmount)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-primary-600 font-semibold mb-1">% Distribución</p>
          <p className="text-lg font-bold text-foreground">
            {distribution.totalAmount > 0n
              ? `${((Number(distribution.distributedAmount) * 100) / Number(distribution.totalAmount)).toFixed(1)}%`
              : "0%"}
          </p>
        </div>
      </div>

      {/* Botones de Acción */}
      <div className="flex gap-3">
        {distribution.status === "PENDING" && (
          <button
            onClick={handleStartDistribution}
            disabled={isUpdating}
            className="btn-primary flex-1"
          >
            {isUpdating ? "Procesando..." : "Iniciar Distribución"}
          </button>
        )}

        {distribution.status === "ACTIVE" && (
          <button
            onClick={handleCompleteDistribution}
            disabled={isUpdating}
            className="btn-primary flex-1"
          >
            {isUpdating ? "Procesando..." : "Completar Distribución"}
          </button>
        )}

        {distribution.status === "COMPLETED" && (
          <div className="flex-1 py-3 rounded-custom font-semibold text-center bg-primary-100 text-primary-800 border border-primary-200">
            Distribución Completada
          </div>
        )}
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
