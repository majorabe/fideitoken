"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { shortAddress } from "@/utils/formatting";

type Inversor = { wallet: string; nombre: string | null; email: string | null };

export function OperacionesFideicomiso({
  id,
  simbolo,
  inversores,
}: {
  id: string;
  simbolo: string;
  inversores: Inversor[];
}) {
  const router = useRouter();
  const [wallet, setWallet] = useState(inversores[0]?.wallet ?? "");
  const [cantidad, setCantidad] = useState("100");
  const [error, setError] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function mintear(event: React.FormEvent) {
    event.preventDefault();
    setOcupado(true);
    setError(null);
    setHash(null);
    const response = await fetch(`/api/fideicomisos/${id}/mint`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet, cantidad }),
    });
    const body = (await response.json()) as { error?: string; hash?: string };
    setOcupado(false);
    if (!response.ok || !body.hash) {
      setError(body.error || "No se pudo mintear.");
      return;
    }
    setHash(body.hash);
    router.refresh();
  }

  return (
    <section className="card-clean">
      <h2 className="font-poppins text-xl font-bold">Mintear {simbolo}</h2>
      <p className="mt-2 text-sm text-slate-600">
        La cuenta 1 firma el mint. El destino tiene que estar verificado en este fideicomiso.
      </p>
      <form onSubmit={mintear} className="mt-4 space-y-4">
        <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
        <label className="block text-sm font-semibold">
          Inversor
          {inversores.length > 0 ? (
            <select className="mt-1 w-full" value={wallet} onChange={(event) => setWallet(event.target.value)} required>
              {inversores.map((item) => (
                <option key={item.wallet} value={item.wallet}>
                  {item.nombre || item.email || shortAddress(item.wallet)}
                </option>
              ))}
            </select>
          ) : (
            <input className="mt-1 w-full font-mono" value={wallet} onChange={(event) => setWallet(event.target.value)} required pattern="0x[a-fA-F0-9]{40}" title="Dirección de 20 bytes" />
          )}
        </label>
        <label className="block text-sm font-semibold">
          Cantidad
          <input className="mt-1 w-full" value={cantidad} onChange={(event) => setCantidad(event.target.value)} required />
        </label>
        {error && <p className="text-sm text-red-700">{error}</p>}
        {hash && <p className="break-all font-mono text-sm text-slate-600">Tx {hash}</p>}
        <button type="submit" className="btn-primary" disabled={ocupado}>
          {ocupado ? "Minteando…" : "Mintear"}
        </button>
      </form>
    </section>
  );
}
