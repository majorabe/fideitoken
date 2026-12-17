import { auth } from "@/auth";
import { ReclamarDistribucion } from "@/components/ReclamarDistribucion";
import { SignOutButton } from "@/components/SignOutButton";
import { listarDistribuciones } from "@/lib/distribuciones";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function DistribucionesInversorPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil === "ADMIN") redirect("/admin");
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user?.walletAddress) redirect("/cuenta");

  const filas = await listarDistribuciones(undefined, user.walletAddress);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-poppins text-4xl font-bold">Distribuciones</h1>
            <p className="mt-2 text-slate-600">Cada reclamo cobra tu parte del snapshot y no se puede repetir.</p>
          </div>
          <SignOutButton />
        </div>
        {filas.length === 0 ? (
          <p className="text-slate-600">No tenés distribuciones pendientes ni cobradas.</p>
        ) : (
          <ul className="grid gap-4">
            {filas.map((item) => (
              <li key={item.id} className="card-clean">
                <p className="font-semibold">{item.nombre || item.token}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {item.yaReclamo ? "Reclamado" : "Pendiente"} · parte {item.parte} USDC · total {item.monto} USDC
                </p>
                <div className="mt-4">
                  <ReclamarDistribucion id={item.id} parte={item.parte || "0"} yaReclamo={item.yaReclamo} />
                </div>
              </li>
            ))}
          </ul>
        )}
        <Link href="/cuenta" className="mt-8 inline-flex text-sm text-primary-800 underline">
          Volver a tu cuenta
        </Link>
      </div>
    </div>
  );
}
