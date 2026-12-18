"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function TransferirTokens({ fideicomisoId }: { fideicomisoId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOcupado(true);
    setError(null);
    const datos = new FormData(event.currentTarget);
    const response = await fetch("/api/cuenta/transferir", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fideicomisoId,
        destino: String(datos.get("destino") ?? ""),
        cantidad: String(datos.get("cantidad") ?? ""),
      }),
    });
    const body = (await response.json()) as { error?: string };
    setOcupado(false);
    if (!response.ok) {
      setError(body.error || "No se pudo transferir.");
      return;
    }
    setListo(true);
    router.refresh();
  }

  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer text-slate-600">Transferir tokens</summary>
      <p className="mt-2 text-slate-600">
        Podés transferir tokens a otro inversor verificado, si el período de bloqueo terminó.
      </p>
      <form className="mt-3 space-y-3" onSubmit={enviar}>
        <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
        <label className="block font-semibold">
          Cuenta destino
          <input className="mt-1 w-full font-mono" name="destino" required pattern="0x[a-fA-F0-9]{40}" title="Dirección de 20 bytes" placeholder="0x..." />
        </label>
        <label className="block font-semibold">
          Cantidad de tokens
          <input className="mt-1 w-full" name="cantidad" required />
        </label>
        {error && <p className="text-red-700">{error}</p>}
        {listo && <p className="text-emerald-800">La transferencia quedó hecha.</p>}
        <button className="btn-secondary" type="submit" disabled={ocupado}>
          {ocupado ? "Transfiriendo…" : "Transferir"}
        </button>
      </form>
    </details>
  );
}
