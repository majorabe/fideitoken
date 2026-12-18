"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Movimiento } from "@/lib/reglas";
import { shortAddress } from "@/utils/formatting";

export function CarteraInversor({
  fideicomisos,
  movimientos,
}: {
  fideicomisos: { id: string; nombre: string; simbolo: string; saldo: string; verificado: boolean }[];
  movimientos: Movimiento[];
}) {
  const router = useRouter();
  const [fideicomisoId, setFideicomisoId] = useState(fideicomisos[0]?.id ?? "");
  const [destino, setDestino] = useState("");
  const [cantidad, setCantidad] = useState("10");
  const [motivo, setMotivo] = useState<string | null>(null);
  const [permitido, setPermitido] = useState(false);
  const [hash, setHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function consultar(enviar: boolean) {
    setOcupado(true);
    setError(null);
    setHash(null);
    const response = await fetch("/api/cuenta/transferencia", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fideicomisoId, destino, cantidad, enviar }),
    });
    const body = (await response.json()) as { error?: string; permitido?: boolean; motivo?: string | null; hash?: string | null };
    setOcupado(false);
    if (!response.ok) {
      setPermitido(false);
      setMotivo(body.motivo || body.error || "No se pudo comprobar la transferencia.");
      return;
    }
    setPermitido(Boolean(body.permitido));
    setMotivo(body.motivo ?? (body.permitido ? "La transferencia está permitida." : null));
    setHash(body.hash ?? null);
    if (body.hash) router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="card-clean">
        <h2 className="font-poppins text-xl font-bold">Transferir</h2>
        <p className="mt-2 text-sm text-slate-600">
          Antes de enviar se lee si el destino está verificado y si el compliance deja pasar la cantidad.
        </p>
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void consultar(false);
          }}
        >
          <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
          <label className="block text-sm font-semibold">
            Fideicomiso
            <select className="mt-1 w-full" value={fideicomisoId} onChange={(event) => setFideicomisoId(event.target.value)} required>
              {fideicomisos.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre} · {item.saldo} {item.simbolo}
                  {item.verificado ? "" : " · sin verificar"}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Destino
            <input className="mt-1 w-full font-mono" value={destino} onChange={(event) => setDestino(event.target.value)} required pattern="0x[a-fA-F0-9]{40}" title="Dirección de 20 bytes" />
          </label>
          <label className="block text-sm font-semibold">
            Cantidad
            <input className="mt-1 w-full" value={cantidad} onChange={(event) => setCantidad(event.target.value)} required />
          </label>
          {motivo && <p className={`text-sm ${permitido ? "text-emerald-800" : "text-red-700"}`}>{motivo}</p>}
          {hash && <p className="break-all font-mono text-sm text-slate-600">Tx {hash}</p>}
          {error && <p className="text-sm text-red-700">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" className="btn-secondary" disabled={ocupado}>
              {ocupado ? "Revisando…" : "Revisar"}
            </button>
            <button type="button" className="btn-primary" disabled={ocupado || !permitido} onClick={() => void consultar(true)}>
              Enviar
            </button>
          </div>
        </form>
      </section>
      <section className="card-clean">
        <h2 className="font-poppins text-xl font-bold">Historial</h2>
        {movimientos.length === 0 ? (
          <p className="mt-2 text-slate-600">Todavía no hay transferencias de tu wallet.</p>
        ) : (
          <ul className="mt-4 space-y-3 text-sm">
            {movimientos.map((item) => (
              <li key={item.hash} className="border-t border-primary-100 pt-3">
                <p>
                  {item.cantidad} · {shortAddress(item.desde)} → {shortAddress(item.hacia)}
                </p>
                <p className="break-all font-mono text-slate-500">{item.hash}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
