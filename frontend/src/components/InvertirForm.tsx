"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { calcularTokens, PAGO_PRUEBA } from "@/lib/inversionCalculo";
import { formatCantidadIngresada } from "@/utils/formatting";

export function InvertirForm({
  fideicomisoId,
  valorNominal,
  decimales,
  moneda,
  minimo,
}: {
  fideicomisoId: string;
  valorNominal: string;
  decimales: number;
  moneda: string;
  minimo: string;
}) {
  const router = useRouter();
  const [monto, setMonto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [pago, setPago] = useState<{ referencia: string; tokens: string; monto: string } | null>(null);
  const calculo = useMemo(() => (monto ? calcularTokens(monto, valorNominal, decimales) : null), [monto, valorNominal, decimales]);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOcupado(true);
    setError(null);
    const datos = new FormData(event.currentTarget);
    const response = await fetch("/api/suscripciones", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fideicomisoId,
        monto,
        acepta: datos.get("acepta") === "on",
      }),
    });
    const body = (await response.json()) as { error?: string; suscripcion?: { referencia: string; tokens: string; monto: string } };
    setOcupado(false);
    if (!response.ok || !body.suscripcion) {
      setError(body.error || "No pudimos registrar la inversión.");
      return;
    }
    setPago(body.suscripcion);
    router.refresh();
  }

  if (pago) {
    return (
      <div className="mt-6 space-y-3 rounded-xl bg-primary-50 p-4 text-sm">
        <p className="font-semibold">Pendiente de pago</p>
        <p>Cuando confirmemos tu pago, vas a ver los tokens en Mis inversiones.</p>
        <p>Vas a recibir {formatCantidadIngresada(pago.tokens)} tokens por {formatCantidadIngresada(pago.monto)} {moneda}.</p>
        <dl className="grid gap-2">
          <div><dt className="text-slate-500">Alias</dt><dd className="font-mono">{PAGO_PRUEBA.alias}</dd></div>
          <div><dt className="text-slate-500">CBU</dt><dd className="font-mono">{PAGO_PRUEBA.cbu}</dd></div>
          <div><dt className="text-slate-500">Titular</dt><dd>{PAGO_PRUEBA.titular}</dd></div>
          <div><dt className="text-slate-500">Referencia</dt><dd className="font-mono">{pago.referencia}</dd></div>
        </dl>
        <ol className="list-decimal pl-5 text-slate-600">
          <li>Pendiente de pago</li>
          <li>Pago recibido</li>
          <li>Tokens emitidos</li>
        </ol>
      </div>
    );
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={enviar}>
      <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
      <label className="block text-sm font-semibold">
        Monto a invertir ({moneda || "moneda"})
        <input className="mt-1 w-full" value={monto} onChange={(event) => setMonto(event.target.value)} required />
      </label>
      <p className="text-sm text-slate-600">
        {calculo
          ? `Con ese monto recibís ${formatCantidadIngresada(calculo.texto)} tokens.`
          : monto
            ? "Ese monto no coincide con una cantidad exacta de tokens."
            : `Cada token vale ${formatCantidadIngresada(valorNominal)} ${moneda}. El mínimo es ${formatCantidadIngresada(minimo) || minimo} tokens.`}
      </p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="acepta" required className="mt-1" />
        Acepto el contrato y el prospecto de este fideicomiso.
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button className="btn-primary" type="submit" disabled={ocupado || !calculo}>
        {ocupado ? "Registrando…" : "Confirmar inversión"}
      </button>
    </form>
  );
}
