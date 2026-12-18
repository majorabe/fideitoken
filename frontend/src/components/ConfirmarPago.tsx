"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ConfirmarPago({ id, fideicomisoId, estado }: { id: string; fideicomisoId: string; estado: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  if (estado === "EMITIDA") return <p className="text-sm font-semibold text-emerald-800">Tokens emitidos</p>;

  async function confirmar() {
    setOcupado(true);
    setError(null);
    const response = await fetch(`/api/fideicomisos/${fideicomisoId}/suscripciones`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const body = (await response.json()) as { error?: string };
    setOcupado(false);
    if (!response.ok) {
      setError(body.error || "No se pudo confirmar el pago.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button type="button" className="btn-primary" onClick={() => void confirmar()} disabled={ocupado}>
        {ocupado ? "Confirmando…" : "Confirmar pago"}
      </button>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
