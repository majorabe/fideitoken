import { auth } from "@/auth";
import { ConfirmarPago } from "@/components/ConfirmarPago";
import { prisma } from "@/lib/prisma";
import { formatCantidadIngresada } from "@/utils/formatting";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

const ESTADO: Record<string, string> = {
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGO_RECIBIDO: "Pago recibido",
  EMITIDA: "Tokens emitidos",
};

export default async function SuscripcionesPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil !== "ADMIN") redirect("/cuenta");
  const fideicomiso = await prisma.fideicomiso.findUnique({
    where: { id: params.id },
    include: { suscripciones: { include: { user: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!fideicomiso) notFound();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <Link href={`/admin/fideicomisos/${fideicomiso.id}`} className="text-sm text-primary-800 underline">
          Volver al fideicomiso
        </Link>
        <h1 className="mt-4 font-poppins text-4xl font-bold">Suscripciones</h1>
        <p className="mt-2 text-slate-600">{fideicomiso.nombre}</p>
        {fideicomiso.suscripciones.length === 0 ? (
          <p className="mt-8 text-slate-600">Todavía no hay intenciones de inversión.</p>
        ) : (
          <ul className="mt-8 space-y-4">
            {fideicomiso.suscripciones.map((item) => (
              <li key={item.id} className="card-clean space-y-2">
                <p className="font-semibold">{item.user.email}</p>
                <p className="text-sm text-slate-600">
                  {ESTADO[item.estado] ?? item.estado} · {formatCantidadIngresada(item.monto)} {fideicomiso.moneda} · {formatCantidadIngresada(item.tokens)} tokens
                </p>
                <p className="font-mono text-sm">Referencia {item.referencia}</p>
                <ConfirmarPago id={item.id} fideicomisoId={fideicomiso.id} estado={item.estado} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
