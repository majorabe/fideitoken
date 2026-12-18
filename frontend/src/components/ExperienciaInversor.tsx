"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormularioVerificacion } from "@/components/FormularioVerificacion";
import { TransferirTokens } from "@/components/TransferirTokens";
import { ReclamarDistribucion } from "@/components/ReclamarDistribucion";
import { AyudaCorta } from "@/components/AyudaCorta";
import { PAGO_PRUEBA } from "@/lib/inversionCalculo";
import { PASOS_INVERSOR, cuandoDisponible } from "@/lib/pasoInversor";
import { formatCantidadIngresada, shortAddress } from "@/utils/formatting";

type KycVista = {
  nombre: string;
  apellido: string;
  documento: string;
  fechaNacimiento: string;
  pais: string;
  domicilio: string;
  origenFondos: string;
  pep: boolean;
  archivoNombre: string | null;
  dniDorsoNombre: string;
  estado: string;
  motivo: string | null;
  habilitado: boolean;
};

type Panel = {
  email: string;
  bienvenidaVista: boolean;
  wallet: string | null;
  gas: string;
  kyc: KycVista | null;
  situacion: { paso: number; rechazada: boolean; completa: boolean };
  inversiones: { id: string; nombre: string; simbolo: string; tokens: string; valor: string | null; moneda: string; participacion: string }[];
  suscripciones: { id: string; nombre: string; monto: string; moneda: string; tokens: string; referencia: string; estado: string }[];
  cobros: { id: string; nombre: string; parte: string | null; yaReclamo: boolean }[];
};

const ESTADO_PAGO: Record<string, string> = {
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGO_RECIBIDO: "Pago recibido",
  EMITIDA: "Tokens emitidos",
};

function Bienvenida() {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);

  async function empezar() {
    setOcupado(true);
    await fetch("/api/cuenta/bienvenida", { method: "POST" });
    router.refresh();
  }

  const tarjetas = [
    ["Qué es FideiToken", "Invertís en fideicomisos reales a través de tokens."],
    ["Cómo funciona", "Te verificás una vez, elegís un fideicomiso, invertís y cobrás rentas."],
    ["Tu cuenta es segura", "Tu wallet se crea sola. No tenés que guardar claves."],
  ];

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-poppins text-4xl font-bold">Bienvenido a FideiToken</h1>
      <p className="mt-2 text-slate-600">En tres ideas, antes de empezar.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {tarjetas.map(([titulo, texto]) => (
          <article key={titulo} className="card-clean">
            <h2 className="font-poppins text-xl font-bold">{titulo}</h2>
            <p className="mt-2 text-slate-600">{texto}</p>
          </article>
        ))}
      </div>
      <button type="button" className="btn-primary mt-8" onClick={() => void empezar()} disabled={ocupado}>
        {ocupado ? "Abriendo…" : "Empezar"}
      </button>
    </div>
  );
}

function WalletPlegada({ direccion, gas }: { direccion: string | null; gas: string }) {
  const [clave, setClave] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    if (!direccion) return;
    await navigator.clipboard.writeText(direccion);
    setCopiado(true);
  }

  async function exportar() {
    const response = await fetch("/api/cuenta/clave", { method: "POST" });
    const body = (await response.json()) as { error?: string; clave?: string };
    if (!response.ok || !body.clave) {
      setAviso(body.error || "No pudimos mostrar la clave.");
      return;
    }
    setClave(body.clave);
  }

  return (
    <details className="card-clean">
      <summary className="cursor-pointer font-poppins text-xl font-bold">Tu wallet</summary>
      <div className="mt-4 space-y-3 text-sm">
        <p className="text-slate-600">
          Esta dirección se creó con tu email. No hace falta MetaMask ni Rabby: esos programas los usa el equipo para firmar. La clave queda cifrada y solo vos podés exportarla.
        </p>
        <p>
          Dirección: <span className="font-mono" title={direccion ?? undefined}>{shortAddress(direccion)}</span>
          {direccion && (
            <button type="button" className="ml-2 text-primary-800 underline" onClick={() => void copiar()}>
              {copiado ? "Copiada" : "Copiar"}
            </button>
          )}
        </p>
        <p>
          Saldo para operar
          <AyudaCorta texto="Es el saldo que cubre el costo de activar la cuenta o transferir en la red. No es tu inversión." />
          : {gas}
        </p>
        <p className="text-slate-600">Exportar la clave le da el control de esta cuenta a quien la vea.</p>
        <button type="button" className="btn-secondary" onClick={() => void exportar()}>
          Exportar clave
        </button>
        {aviso && <p className="text-red-700">{aviso}</p>}
        {clave && <p className="break-all font-mono text-xs">{clave}</p>}
      </div>
    </details>
  );
}

export function ExperienciaInversor({ panel }: { panel: Panel }) {
  if (!panel.bienvenidaVista) return <Bienvenida />;
  const { situacion, kyc } = panel;
  const paso = situacion.completa ? 5 : situacion.paso;
  const pendientes = panel.cobros.filter((item) => !item.yaReclamo);
  const cobradas = panel.cobros.filter((item) => item.yaReclamo);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-poppins text-4xl font-bold">Tu cuenta</h1>
      <p className="mt-2 text-slate-600">{panel.email}</p>

      <ol className="mt-8 grid gap-3 sm:grid-cols-5">
        {PASOS_INVERSOR.map((titulo, indice) => {
          const numero = indice + 1;
          const listo = numero < paso || (numero === 5 && situacion.completa);
          const actual = numero === paso && !situacion.completa;
          const problema = numero === 3 && situacion.rechazada;
          const futuro = !listo && !actual && !problema;
          return (
            <li
              key={titulo}
              className={`rounded-xl border px-3 py-3 text-sm ${
                actual ? "border-primary-700 bg-primary-50" : problema ? "border-red-300 bg-red-50" : "border-slate-200 bg-white"
              } ${futuro ? "text-slate-400" : ""}`}
            >
              <p className="font-semibold">
                {numero}. {titulo} {listo ? "✓" : ""}
              </p>
              {futuro && <p className="mt-1 text-xs">{cuandoDisponible(numero)}</p>}
              {problema && <p className="mt-1 text-xs text-red-700">Rechazada</p>}
            </li>
          );
        })}
      </ol>

      <section className="card-clean mt-8">
        <h2 className="font-poppins text-2xl font-bold">Tu próximo paso</h2>
        {situacion.paso === 2 && (
          <div className="mt-4">
            <p className="mb-4 text-slate-600">
              {situacion.rechazada
                ? "Revisá los datos y volvé a enviarlos."
                : "Completá tus datos una sola vez. Después los revisamos."}
            </p>
            <FormularioVerificacion motivo={kyc?.motivo} inicial={situacion.rechazada ? kyc : null} />
          </div>
        )}
        {situacion.paso === 3 && (
          <div className="mt-4 space-y-2">
            <p className="text-lg font-semibold">En revisión</p>
            <p>Suele tardar hasta 48 h hábiles. Te avisamos por email.</p>
          </div>
        )}
        {situacion.paso === 4 && <ActivarCuenta />}
        {situacion.paso === 5 && !situacion.completa && (
          <div className="mt-4 space-y-3">
            <p>Tu cuenta ya está activa. El siguiente paso es elegir un fideicomiso.</p>
            <Link href="/fideicomisos" className="btn-primary inline-flex">
              Ver fideicomisos
            </Link>
          </div>
        )}
        {situacion.completa && (
          <div className="mt-4 space-y-3">
            <p>Tu cuenta está activa. Podés invertir de nuevo o mirar tus cobros.</p>
            <Link href="/fideicomisos" className="btn-primary inline-flex">
              Ver fideicomisos
            </Link>
          </div>
        )}
      </section>

      <section className="card-clean mt-6">
        <h2 className="font-poppins text-xl font-bold">Mis inversiones</h2>
        {panel.suscripciones.length > 0 && (
          <ul className="mt-4 space-y-3">
            {panel.suscripciones.map((item) => (
              <li key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-semibold">{item.nombre}</p>
                <p>
                  {ESTADO_PAGO[item.estado] ?? item.estado} · {formatCantidadIngresada(item.tokens)} tokens · {formatCantidadIngresada(item.monto)} {item.moneda}
                </p>
                {item.estado === "PENDIENTE_PAGO" && (
                  <p className="mt-1 text-slate-600">
                    Pagá a {PAGO_PRUEBA.alias} (CBU {PAGO_PRUEBA.cbu}) con la referencia {item.referencia}. Cuando confirmemos tu pago, vas a ver los tokens acá.
                  </p>
                )}
                {item.estado === "PAGO_RECIBIDO" && <p className="mt-1">Recibimos el pago. Estamos emitiendo los tokens.</p>}
              </li>
            ))}
          </ul>
        )}
        {panel.inversiones.length === 0 ? (
          <p className="mt-4 text-slate-600">
            Todavía no tenés tokens.{" "}
            <Link href="/fideicomisos" className="text-primary-800 underline">
              Mirá el catálogo
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {panel.inversiones.map((item) => (
              <li key={item.id} className="border-t border-slate-100 pt-4">
                <p className="font-semibold">{item.nombre}</p>
                <p className="text-sm text-slate-600">
                  {item.tokens} {item.simbolo}
                  {item.valor ? ` · valor estimado ${item.valor} ${item.moneda}` : ""} · {item.participacion} de participación
                </p>
                <TransferirTokens fideicomisoId={item.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card-clean mt-6">
        <h2 className="font-poppins text-xl font-bold">Mis cobros</h2>
        {panel.cobros.length === 0 ? (
          <p className="mt-3 text-slate-600">Cuando haya una renta para vos, va a aparecer acá.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {pendientes.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-500">Pendientes</h3>
                <ul className="mt-2 space-y-3">
                  {pendientes.map((item) => (
                    <li key={item.id}>
                      <p className="font-semibold">{item.nombre}</p>
                      <ReclamarDistribucion id={item.id} parte={item.parte || "0"} yaReclamo={false} simple />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {cobradas.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-500">Cobradas</h3>
                <ul className="mt-2 space-y-2 text-sm">
                  {cobradas.map((item) => (
                    <li key={item.id}>
                      {item.nombre} · {item.parte} USDC
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      <div className="mt-6">
        <WalletPlegada direccion={panel.wallet} gas={panel.gas} />
      </div>
    </div>
  );
}

function ActivarCuenta() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function activar() {
    setOcupado(true);
    setError(null);
    const response = await fetch("/api/kyc/confirmar", { method: "POST" });
    const body = (await response.json()) as { error?: string };
    setOcupado(false);
    if (!response.ok) {
      setError(body.error || "No pudimos activar la cuenta.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-4 space-y-3">
      <p>Tu identidad fue aprobada.</p>
      <p>Esto habilita tu wallet para recibir tokens. Es un solo paso y no tiene costo.</p>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button type="button" className="btn-primary" onClick={() => void activar()} disabled={ocupado}>
        {ocupado ? "Activando…" : "Activar mi cuenta"}
      </button>
    </div>
  );
}
