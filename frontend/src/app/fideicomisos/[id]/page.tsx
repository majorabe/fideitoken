import { auth } from "@/auth";
import { InvertirForm } from "@/components/InvertirForm";
import { obtenerDelCatalogo } from "@/lib/catalogo";
import { prisma } from "@/lib/prisma";
import { PASOS_INVERSOR, situacionInversor } from "@/lib/pasoInversor";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function FideicomisoPublicoPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  const ficha = await obtenerDelCatalogo(params.id);
  if (!ficha) notFound();

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { kyc: true, suscripciones: true },
  });
  const activa = Boolean(user?.kyc?.habilitado);
  const situacion = situacionInversor(
    user?.kyc ? { estado: user.kyc.estado, habilitado: user.kyc.habilitado } : null,
    (user?.suscripciones ?? []).some((item) => item.estado === "EMITIDA")
  );
  const pasoPendiente = Math.min(situacion.paso, 5);
  const bloqueo =
    ficha.lockupDias === 0
      ? "No hay período de bloqueo. Cuando tengas los tokens, podés transferirlos a otro inversor verificado."
      : `Durante ${ficha.lockupDias} días desde el ${ficha.fechaInicio || "inicio"} no vas a poder transferir los tokens.`;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <Link href="/fideicomisos" className="text-sm text-primary-800 underline">
          Volver al catálogo
        </Link>
        <p className="mt-4 text-sm text-slate-500">{ficha.tipo}</p>
        <h1 className="font-poppins text-4xl font-bold">{ficha.nombre}</h1>
        <p className="mt-2 text-primary-800">{ficha.rentabilidad}</p>

        <section className="card-clean mt-6 space-y-3">
          <h2 className="font-poppins text-xl font-bold">El proyecto</h2>
          <p>{ficha.descripcion || "La descripción se publica con el contrato."}</p>
          <p><span className="text-slate-500">Fiduciario: </span>{ficha.fiduciario || "A confirmar"}</p>
          <p><span className="text-slate-500">Plazo: </span>{ficha.plazo}</p>
          <p><span className="text-slate-500">Valor por token: </span>{ficha.valorToken}</p>
          <p><span className="text-slate-500">Mínimo: </span>{ficha.minimo}</p>
          <div>
            <p className="text-slate-500">Cupo</p>
            <p>{ficha.cupoTexto}</p>
            {ficha.cupo !== null && (
              <span className="mt-2 block h-2 overflow-hidden rounded-full bg-slate-100">
                <span className="block h-full bg-primary-700" style={{ width: `${ficha.cupo}%` }} />
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            {ficha.contratoNombre && (
              <a className="text-primary-800 underline" href={`/api/fideicomisos/${ficha.id}/documento?cual=contrato`}>
                {ficha.contratoNombre}
              </a>
            )}
            {ficha.prospectoNombre && (
              <a className="text-primary-800 underline" href={`/api/fideicomisos/${ficha.id}/documento?cual=prospecto`}>
                {ficha.prospectoNombre}
              </a>
            )}
          </div>
        </section>

        <section className="card-clean mt-6 space-y-3">
          <h2 className="font-poppins text-xl font-bold">Cronograma</h2>
          <p><span className="font-semibold">Desbloqueo. </span>{bloqueo}</p>
          <p>
            <span className="font-semibold">Pagos. </span>
            Las rentas aparecen en Mis cobros cuando la administración las publica. Cobrar es un botón.
          </p>
        </section>

        <section className="card-clean mt-6">
          <h2 className="font-poppins text-xl font-bold">Riesgos</h2>
          <p className="mt-2 text-slate-600">
            Podés perder parte o todo el dinero si el proyecto no rinde como estaba previsto. Los tokens no son un depósito bancario. Leé el contrato antes de invertir.
          </p>
        </section>

        <section className="card-clean mt-6">
          <h2 className="font-poppins text-xl font-bold">Invertir</h2>
          {activa && ficha.valorNominal ? (
            <InvertirForm
              fideicomisoId={ficha.id}
              valorNominal={ficha.valorNominal}
              decimales={ficha.decimales}
              moneda={ficha.moneda}
              minimo={ficha.minimoInversor}
            />
          ) : activa ? (
            <p className="mt-3 text-slate-600">Este fideicomiso todavía no publica el valor de cada token.</p>
          ) : (
            <p className="mt-3 text-slate-600">
              Primero completá el paso {pasoPendiente}: {PASOS_INVERSOR[pasoPendiente - 1]}.{" "}
              <Link href="/cuenta" className="text-primary-800 underline">
                Ir a tu cuenta
              </Link>
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
