"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CrearDistribucion({ id, simbolo }: { id: string; simbolo: string }) {
  const router = useRouter();
  const [monto, setMonto] = useState("10");
  const [error, setError] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function crear(event: React.FormEvent) {
    event.preventDefault();
    setOcupado(true);
    setError(null);
    setHash(null);
    const response = await fetch(`/api/fideicomisos/${id}/distribucion`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ monto }),
    });
    const body = (await response.json()) as { error?: string; hash?: string };
    setOcupado(false);
    if (!response.ok || !body.hash) {
      setError(body.error || "No se pudo crear la distribución.");
      return;
    }
    setHash(body.hash);
    router.refresh();
  }

  return (
    <form onSubmit={crear} className="card-clean space-y-4">
      <h2 className="font-poppins text-xl font-bold">Nueva distribución</h2>
      <p className="text-sm text-slate-600">
        Se deposita USDC y el contrato guarda el saldo de {simbolo} de cada tenedor en este bloque.
      </p>
      <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
      <label className="block text-sm font-semibold">
        Monto en USDC
        <input className="mt-1 w-full" value={monto} onChange={(event) => setMonto(event.target.value)} required />
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {hash && <p className="break-all font-mono text-sm text-slate-600">Tx {hash}</p>}
      <button type="submit" className="btn-primary" disabled={ocupado}>
        {ocupado ? "Creando…" : "Crear distribución"}
      </button>
    </form>
  );
}
