"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ReclamarDistribucion({
  id,
  parte,
  yaReclamo,
  simple = false,
}: {
  id: string;
  parte: string;
  yaReclamo: boolean;
  simple?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function reclamar() {
    setOcupado(true);
    setError(null);
    const response = await fetch("/api/cuenta/distribucion", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const body = (await response.json()) as { error?: string; hash?: string };
    setOcupado(false);
    if (!response.ok || !body.hash) {
      setError(body.error || "No se pudo reclamar.");
      return;
    }
    setHash(body.hash);
    router.refresh();
  }

  if (yaReclamo) return <p className="text-sm font-semibold text-emerald-800">{simple ? "Cobrado" : "Reclamado"}</p>;

  return (
    <div>
      <button type="button" className="btn-primary" onClick={reclamar} disabled={ocupado || Number(parte) === 0}>
        {ocupado ? "Cobrando…" : simple ? "Cobrar" : `Reclamar ${parte} USDC`}
      </button>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {hash && !simple && <p className="mt-2 break-all font-mono text-sm text-slate-600">Tx {hash}</p>}
      {hash && simple && <p className="mt-2 text-sm text-emerald-800">Cobro registrado.</p>}
    </div>
  );
}
