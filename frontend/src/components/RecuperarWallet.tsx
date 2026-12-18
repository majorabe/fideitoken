"use client";

import { useState } from "react";
import { shortAddress } from "@/utils/formatting";

type Tenencia = { id: string; nombre: string; simbolo: string; saldo: string; congelado: boolean };
type Inversor = { email: string; nombre: string | null; wallet: string; identity: string | null; tenencias: Tenencia[] };
type Resultado = { walletAnterior: string; walletNueva: string; hashes: string[] };

export function RecuperarWallet() {
  const [email, setEmail] = useState("");
  const [inversor, setInversor] = useState<Inversor | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function buscar(event: React.FormEvent) {
    event.preventDefault();
    setOcupado(true);
    setError(null);
    setResultado(null);
    const response = await fetch(`/api/admin/recuperacion?email=${encodeURIComponent(email)}`);
    const body = (await response.json()) as { error?: string; inversor?: Inversor };
    setOcupado(false);
    if (!response.ok || !body.inversor) {
      setInversor(null);
      setError(body.error || "No encontré ese inversor.");
      return;
    }
    setInversor(body.inversor);
  }

  async function recuperar() {
    if (!inversor) return;
    setOcupado(true);
    setError(null);
    const response = await fetch("/api/admin/recuperacion", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: inversor.email }),
    });
    const body = (await response.json()) as { error?: string } & Partial<Resultado>;
    setOcupado(false);
    if (!response.ok || !body.walletNueva || !body.walletAnterior) {
      setError(body.error || "No se pudo recuperar la wallet.");
      return;
    }
    setResultado({ walletAnterior: body.walletAnterior, walletNueva: body.walletNueva, hashes: body.hashes ?? [] });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={buscar} className="card-clean space-y-4">
        <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
        <label className="block text-sm font-semibold">
          Email del inversor
          <input className="mt-1 w-full" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <button type="submit" className="btn-primary" disabled={ocupado}>
          {ocupado ? "Buscando…" : "Buscar"}
        </button>
      </form>

      {error && <p className="text-sm text-red-700">{error}</p>}

      {inversor && (
        <section className="card-clean space-y-3">
          <h2 className="font-poppins text-xl font-bold">{inversor.nombre || inversor.email}</h2>
          <p className="text-sm text-slate-600">Wallet actual</p>
          <p className="font-mono text-sm" title={inversor.wallet}>{shortAddress(inversor.wallet)}</p>
          <p className="text-sm text-slate-600">ONCHAINID</p>
          <p className="font-mono text-sm" title={inversor.identity ?? undefined}>
            {inversor.identity ? shortAddress(inversor.identity) : "Sin identidad"}
          </p>
          <ul className="space-y-2 text-sm">
            {inversor.tenencias.map((item) => (
              <li key={item.id}>
                {item.nombre}: {item.saldo} {item.simbolo}
                {item.congelado ? " · congelada" : ""}
              </li>
            ))}
          </ul>
          <p className="text-sm text-slate-600">
            Se agrega la wallet nueva a la identidad y el agente mueve el saldo. La clave anterior se reemplaza.
          </p>
          <button type="button" className="btn-primary" onClick={recuperar} disabled={ocupado || !inversor.identity}>
            {ocupado ? "Recuperando…" : "Recuperar wallet"}
          </button>
        </section>
      )}

      {resultado && (
        <section className="card-clean space-y-2">
          <h2 className="font-poppins text-xl font-bold">Wallet recuperada</h2>
          <p className="text-sm text-slate-600">Anterior</p>
          <p className="font-mono text-sm" title={resultado.walletAnterior}>{shortAddress(resultado.walletAnterior)}</p>
          <p className="text-sm text-slate-600">Nueva</p>
          <p className="font-mono text-sm" title={resultado.walletNueva}>{shortAddress(resultado.walletNueva)}</p>
          <ul className="space-y-1">
            {resultado.hashes.map((hash) => (
              <li key={hash} className="break-all font-mono text-xs text-slate-500">
                {hash}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
