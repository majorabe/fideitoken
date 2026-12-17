import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ColaKyc } from "@/components/ColaKyc";
import { SignOutButton } from "@/components/SignOutButton";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function AdminKycPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil !== "ADMIN") redirect("/cuenta");

  const rows = await prisma.kycSolicitud.findMany({
    orderBy: { updatedAt: "desc" },
    include: { user: { select: { email: true, walletAddress: true } } },
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-poppins text-4xl font-bold">Verificaciones</h1>
            <p className="mt-2 text-slate-600">
              Aprobar crea la identidad y firma el sello. El inversor lo confirma desde su cuenta.
            </p>
          </div>
          <SignOutButton />
        </div>
        <ColaKyc
          inicial={rows.map((item) => ({
            id: item.id,
            nombre: item.nombre,
            documento: item.documento,
            pais: item.pais,
            paisCodigo: item.paisCodigo,
            origenFondos: item.origenFondos,
            archivoNombre: item.archivoNombre,
            estado: item.estado,
            motivo: item.motivo,
            identityAddress: item.identityAddress,
            identityTx: item.identityTx,
            confirmTx: item.confirmTx,
            habilitado: item.habilitado,
            email: item.user.email,
            walletAddress: item.user.walletAddress,
          }))}
        />
        <Link href="/admin" className="mt-8 inline-flex text-sm text-primary-800 underline">
          Volver al panel
        </Link>
      </div>
    </div>
  );
}
