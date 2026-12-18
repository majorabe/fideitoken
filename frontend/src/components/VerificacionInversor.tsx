"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { PAISES } from "@/lib/paises";
import { shortAddress } from "@/utils/formatting";

export type SolicitudKyc = {
  nombre: string;
  documento: string;
  pais: string;
  origenFondos: string;
  archivoNombre: string | null;
  estado: string;
  motivo: string | null;
  identityAddress: string | null;
  confirmTx: string | null;
  habilitado: boolean;
};

const ESTADO: Record<string, string> = {
  PENDIENTE: "Pendiente",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
};

function etiqueta(solicitud: SolicitudKyc) {
  if (solicitud.habilitado) return "Habilitado";
  if (solicitud.estado === "APROBADO" && solicitud.identityAddress) return "Falta confirmar";
  return ESTADO[solicitud.estado] ?? solicitud.estado;
}

export function VerificacionInversor({ inicial }: { inicial: SolicitudKyc | null }) {
  const router = useRouter();
  const [solicitud, setSolicitud] = useState(inicial);
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [documento, setDocumento] = useState(inicial?.documento ?? "");
  const [pais, setPais] = useState(inicial?.pais ?? "Argentina");
  const [origenFondos, setOrigenFondos] = useState(inicial?.origenFondos ?? "");
  const [archivoNombre, setArchivoNombre] = useState(inicial?.archivoNombre ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bloqueada = solicitud?.estado === "PENDIENTE" || solicitud?.estado === "APROBADO";

  async function enviar(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch("/api/kyc/solicitud", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nombre, documento, pais, origenFondos, archivoNombre }),
    });
    const body = (await response.json()) as { error?: string; solicitud?: SolicitudKyc };
    setBusy(false);
    if (!response.ok || !body.solicitud) {
      setError(body.error || "No se pudo enviar la verificación.");
      return;
    }
    setSolicitud(body.solicitud);
    router.refresh();
  }

  async function confirmar() {
    setBusy(true);
    setError(null);
    const response = await fetch("/api/kyc/confirmar", { method: "POST" });
    const body = (await response.json()) as { error?: string; solicitud?: SolicitudKyc };
    setBusy(false);
    if (body.solicitud) setSolicitud(body.solicitud);
    if (!response.ok) {
      setError(body.error || "No se pudo confirmar el sello.");
      return;
    }
    router.refresh();
  }

  return (
    <section className="card-clean mt-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-poppins text-xl font-semibold">Verificación</h2>
        {solicitud && (
          <span className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-800">
            {etiqueta(solicitud)}
          </span>
        )}
      </div>
      <p className="text-sm text-slate-600">
        Los datos quedan en la base local. Cuando la administración aprueba, confirmás el sello con tu wallet de prueba.
      </p>
      {solicitud?.estado === "RECHAZADO" && solicitud.motivo && (
        <p className="text-sm text-red-700">Motivo del rechazo: {solicitud.motivo}</p>
      )}
      {bloqueada ? (
        <>
        <dl className="space-y-2 text-sm">
          <div><dt className="text-slate-500">Nombre</dt><dd>{solicitud.nombre}</dd></div>
          <div><dt className="text-slate-500">Documento</dt><dd>{solicitud.documento}</dd></div>
          <div><dt className="text-slate-500">País</dt><dd>{solicitud.pais}</dd></div>
          <div><dt className="text-slate-500">Origen de los fondos</dt><dd>{solicitud.origenFondos}</dd></div>
          <div>
            <dt className="text-slate-500">Archivo</dt>
            <dd>{solicitud.archivoNombre || "Sin archivo"}</dd>
          </div>
          {solicitud.identityAddress && (
            <div>
              <dt className="text-slate-500">Identidad</dt>
              <dd className="font-mono text-xs" title={solicitud.identityAddress}>{shortAddress(solicitud.identityAddress)}</dd>
            </div>
          )}
          {solicitud.confirmTx && (
            <div>
              <dt className="text-slate-500">Transacción</dt>
              <dd className="break-all font-mono text-xs">{solicitud.confirmTx}</dd>
            </div>
          )}
        </dl>
        {solicitud.estado === "APROBADO" && solicitud.identityAddress && !solicitud.habilitado && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirmar()}
            className="rounded-full bg-primary-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? "Confirmando…" : "Confirmar sello"}
          </button>
        )}
        {error && <p className="text-sm text-red-700">{error}</p>}
        </>
      ) : (
        <form onSubmit={enviar} className="space-y-3">
          <Campo id="nombre" label="Nombre" value={nombre} onChange={setNombre} />
          <Campo id="documento" label="Documento" value={documento} onChange={setDocumento} />
          <label className="block text-sm font-medium text-slate-700" htmlFor="pais">País</label>
          <select
            id="pais"
            value={pais}
            onChange={(event) => setPais(event.target.value)}
            className="w-full rounded-custom border border-slate-200 px-3 py-2"
          >
            {PAISES.map((item) => (
              <option key={item.codigo}>{item.nombre}</option>
            ))}
          </select>
          <Campo id="origen" label="Origen de los fondos" value={origenFondos} onChange={setOrigenFondos} />
          <label className="block text-sm font-medium text-slate-700" htmlFor="archivo">Documento de identidad</label>
          <input
            id="archivo"
            type="file"
            onChange={(event) => setArchivoNombre(event.target.files?.[0]?.name ?? "")}
            className="block w-full text-sm text-slate-600"
          />
          <p className="text-xs text-slate-500">En esta prueba solo guardamos el nombre del archivo.</p>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-primary-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? "Enviando…" : solicitud ? "Volver a enviar" : "Enviar verificación"}
          </button>
        </form>
      )}
    </section>
  );
}

function Campo({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <label className="block text-sm font-medium text-slate-700" htmlFor={id}>{label}</label>
      <input
        id={id}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-custom border border-slate-200 px-3 py-2"
      />
    </>
  );
}
