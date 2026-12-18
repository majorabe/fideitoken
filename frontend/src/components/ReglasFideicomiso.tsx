"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ReglaVista } from "@/lib/reglas";
import { shortAddress } from "@/utils/formatting";
import { AyudaTermino } from "@/components/AyudaAdmin";

export function ReglasFideicomiso({ id, inicial }: { id: string; inicial: ReglaVista }) {
  const router = useRouter();
  const [reglas, setReglas] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function activar() {
    setOcupado(true);
    setError(null);
    const response = await fetch(`/api/fideicomisos/${id}/reglas`, { method: "POST" });
    const body = (await response.json()) as { error?: string; reglas?: ReglaVista };
    setOcupado(false);
    if (!response.ok || !body.reglas) {
      setError(body.error || "No se pudieron activar las reglas.");
      return;
    }
    setReglas(body.reglas);
    router.refresh();
  }

  return (
    <section className="card-clean space-y-3">
      <h2 className="font-poppins text-xl font-bold">
        Cumplimiento <AyudaTermino termino="compliance" />
      </h2>
      <p className="font-mono text-sm text-slate-600" title={reglas.compliance}>{shortAddress(reglas.compliance)}</p>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-slate-500">Países</dt>
          <dd className="font-semibold">{reglas.paises}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Saldo máximo</dt>
          <dd className="font-semibold">{reglas.saldoMaximo}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Tope de inversores</dt>
          <dd className="font-semibold">{reglas.topeInversores}</dd>
        </div>
      </dl>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button type="button" className="btn-primary" onClick={activar} disabled={ocupado}>
        {ocupado ? "Activando…" : reglas.activas ? "Volver a aplicar las reglas" : "Activar reglas"}
      </button>
    </section>
  );
}
