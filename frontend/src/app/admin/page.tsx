import { auth } from "@/auth";
import { AdminChainRole } from "@/components/AdminChainRole";
import { NuevoFideicomiso } from "@/components/NuevoFideicomiso";
import { SignOutButton } from "@/components/SignOutButton";
import { listarFideicomisos } from "@/lib/fideicomisos";
import Link from "next/link";
import { redirect } from "next/navigation";

function estadoColor(estado: string) {
  if (estado === "Activo") return "bg-emerald-100 text-emerald-800";
  if (estado === "Pausado") return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-700";
}

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil !== "ADMIN") redirect("/cuenta");

  const fideicomisos = await listarFideicomisos();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-poppins text-4xl font-bold">Fideicomisos</h1>
            <p className="mt-2 text-slate-600">
              Cada fila es un token desplegado. La verificación de inversores sigue siendo de toda la plataforma.
            </p>
          </div>
          <SignOutButton />
        </div>

        <AdminChainRole />

        <div className="mb-8 flex justify-end">
          <NuevoFideicomiso />
        </div>

        {fideicomisos.length === 0 ? (
          <p className="text-slate-600">Todavía no hay fideicomisos desplegados.</p>
        ) : (
          <ul className="grid gap-4">
            {fideicomisos.map((item) => (
              <li key={item.id}>
                <Link href={`/admin/fideicomisos/${item.id}`} className="card-clean block hover:border-primary-300">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-poppins text-xl font-bold">{item.nombre}</h2>
                      <p className="text-sm text-slate-500">{item.simbolo}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${estadoColor(item.estado)}`}>
                      {item.estado}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-slate-500">Supply</dt>
                      <dd className="font-semibold">{item.supply}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Inversores</dt>
                      <dd className="font-semibold">{item.inversores}</dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <section className="card-clean mt-10">
          <h2 className="font-poppins text-xl font-bold">Verificaciones</h2>
          <p className="mt-2 text-sm text-slate-600">
            La cola de KYC es global: no pertenece a un fideicomiso.
          </p>
          <div className="mt-4 flex flex-wrap gap-4">
            <Link href="/admin/kyc" className="text-sm font-semibold text-primary-800 underline">
              Abrir verificaciones
            </Link>
            <Link href="/admin/recuperacion" className="text-sm font-semibold text-primary-800 underline">
              Recuperar wallet
            </Link>
            <Link href="/propietaria" className="text-sm font-semibold text-primary-800 underline">
              Emisiones
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
