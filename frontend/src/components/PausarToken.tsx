"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function PausarToken({ id, pausado }: { id: string; pausado: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function cambiar() {
    setOcupado(true);
    setError(null);
    const response = await fetch(`/api/fideicomisos/${id}/pausa`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pausar: !pausado }),
    });
    const body = (await response.json()) as { error?: string };
    setOcupado(false);
    if (!response.ok) {
      setError(body.error || "No se pudo cambiar la pausa.");
      return;
    }
    router.refresh();
  }

  return (
    <section className="card-clean">
      <h2 className="font-poppins text-xl font-bold">{pausado ? "Token pausado" : "Token activo"}</h2>
      <p className="mt-2 text-sm text-slate-600">La cuenta 1 pausa y reanuda las transferencias de este fideicomiso.</p>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <button type="button" className="btn-primary mt-4" onClick={cambiar} disabled={ocupado}>
        {ocupado ? "Firmando…" : pausado ? "Reanudar" : "Pausar"}
      </button>
    </section>
  );
}
