"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RolesForm({ id }: { id: string }) {
  const router = useRouter();
  const [wallet, setWallet] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function cambiar(otorgar: boolean) {
    if (!/^0x[a-fA-F0-9]{40}$/.test(wallet.trim())) {
      setError("La wallet tiene que ser una dirección de 20 bytes.");
      setAviso(null);
      return;
    }
    setOcupado(true);
    setError(null);
    setAviso(null);
    const response = await fetch(`/api/fideicomisos/${id}/agente`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet, otorgar }),
    });
    const body = (await response.json()) as { error?: string; hashes?: string[] };
    setOcupado(false);
    if (!response.ok) {
      setError(body.error || "No se pudo cambiar el agente.");
      return;
    }
    setAviso(otorgar ? "Agente otorgado en el token y en el registro." : "Agente revocado en el token y en el registro.");
    setWallet("");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
      <label className="block text-sm font-semibold">
        Wallet
        <input className="mt-1 w-full font-mono" value={wallet} onChange={(event) => setWallet(event.target.value)} required pattern="0x[a-fA-F0-9]{40}" title="Dirección de 20 bytes" />
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {aviso && <p className="text-sm text-emerald-800">{aviso}</p>}
      <div className="flex gap-3">
        <button type="button" className="btn-primary" disabled={ocupado || wallet.length < 10} onClick={() => cambiar(true)}>
          {ocupado ? "Firmando…" : "Otorgar agente"}
        </button>
        <button type="button" className="btn-primary" disabled={ocupado || wallet.length < 10} onClick={() => cambiar(false)}>
          Revocar agente
        </button>
      </div>
    </div>
  );
}
