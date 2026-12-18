"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { shortAddress } from "@/utils/formatting";

export type SolicitudAdmin = {
  id: string;
  nombre: string;
  documento: string;
  pais: string;
  paisCodigo: number;
  origenFondos: string;
  archivoNombre: string | null;
  estado: string;
  motivo: string | null;
  identityAddress: string | null;
  identityTx: string | null;
  confirmTx: string | null;
  habilitado: boolean;
  email: string | null;
  walletAddress: string | null;
};

const ESTADO: Record<string, string> = {
  PENDIENTE: "Pendiente",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
  HABILITADO: "Habilitado",
};

function etiqueta(item: SolicitudAdmin) {
  if (item.habilitado) return "Habilitado";
  if (item.estado === "APROBADO" && item.identityAddress) return "Falta confirmar";
  return ESTADO[item.estado] ?? item.estado;
}

export function ColaKyc({ inicial }: { inicial: SolicitudAdmin[] }) {
  const router = useRouter();
  const [items, setItems] = useState(inicial);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function resolver(id: string, estado: "APROBADO" | "RECHAZADO") {
    if (estado === "RECHAZADO" && !(motivos[id] ?? "").trim()) {
      setError("Para rechazar, escribí el motivo.");
      return;
    }
    setBusyId(id);
    setError(null);
    const response = await fetch("/api/kyc/cola", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, estado, motivo: motivos[id] ?? "" }),
    });
    const body = (await response.json()) as { error?: string; solicitud?: Partial<SolicitudAdmin> };
    setBusyId(null);
    if (!response.ok) {
      setError(body.error || "No se pudo resolver la solicitud.");
      return;
    }
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              estado,
              motivo: estado === "RECHAZADO" ? motivos[id] ?? "" : null,
              identityAddress: body.solicitud?.identityAddress ?? item.identityAddress,
              identityTx: body.solicitud?.identityTx ?? item.identityTx,
              habilitado: body.solicitud?.habilitado ?? item.habilitado,
            }
          : item
      )
    );
    router.refresh();
  }

  if (items.length === 0) {
    return <p className="text-slate-600">Todavía no hay solicitudes de verificación.</p>;
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-red-700">{error}</p>}
      {items.map((item) => (
        <article key={item.id} className="card-clean space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-poppins text-lg font-semibold">{item.nombre}</h2>
            <span className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-800">
              {etiqueta(item)}
            </span>
          </div>
          <p className="text-sm text-slate-600">{item.email}</p>
          <p className="text-sm">Documento {item.documento} · {item.pais} ({item.paisCodigo})</p>
          <p className="text-sm">Origen de los fondos: {item.origenFondos}</p>
          <p className="text-sm">Archivo: {item.archivoNombre || "Sin archivo"}</p>
          <p className="font-mono text-xs text-slate-500" title={item.walletAddress ?? undefined}>
            {item.walletAddress ? shortAddress(item.walletAddress) : "Sin wallet"}
          </p>
          {item.identityAddress && (
            <p className="font-mono text-xs text-slate-500" title={item.identityAddress}>
              Identidad {shortAddress(item.identityAddress)}
            </p>
          )}
          {item.identityTx && <p className="break-all font-mono text-xs text-slate-500">Tx {item.identityTx}</p>}
          {item.motivo && <p className="text-sm text-red-700">Motivo: {item.motivo}</p>}
          {item.estado === "APROBADO" && !item.identityAddress && (
            <button
              type="button"
              disabled={busyId === item.id}
              onClick={() => void resolver(item.id, "APROBADO")}
              className="rounded-full bg-primary-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {busyId === item.id ? "Registrando…" : "Registrar en la cadena"}
            </button>
          )}
          {item.estado === "PENDIENTE" && (
            <div className="space-y-3 pt-2">
              <label className="block text-sm font-semibold" htmlFor={`motivo-${item.id}`}>
                Motivo del rechazo
                <span className="ml-1 font-normal text-slate-500">obligatorio solo para rechazar</span>
              </label>
              <input
                id={`motivo-${item.id}`}
                value={motivos[item.id] ?? ""}
                onChange={(event) => setMotivos((current) => ({ ...current, [item.id]: event.target.value }))}
                placeholder="Por qué se rechaza"
                className="w-full rounded-custom border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void resolver(item.id, "APROBADO")}
                  className="rounded-full bg-primary-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  Aprobar
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void resolver(item.id, "RECHAZADO")}
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700 disabled:opacity-50"
                >
                  Rechazar
                </button>
              </div>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
