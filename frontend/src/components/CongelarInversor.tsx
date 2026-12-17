"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CongelarInversor({ id, wallet, congelado }: { id: string; wallet: string; congelado: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function cambiar() {
    setOcupado(true);
    setError(null);
    const response = await fetch(`/api/fideicomisos/${id}/congelar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet, congelar: !congelado }),
    });
    const body = (await response.json()) as { error?: string };
    setOcupado(false);
    if (!response.ok) {
      setError(body.error || "No se pudo cambiar el congelamiento.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3">
      <button type="button" className="btn-primary" onClick={cambiar} disabled={ocupado}>
        {ocupado ? "Firmando…" : congelado ? "Unfreeze" : "Freeze"}
      </button>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
