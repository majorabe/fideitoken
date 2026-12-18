import { auth } from "@/auth";
import { AdminChainRole } from "@/components/AdminChainRole";
import { AyudaTermino } from "@/components/AyudaAdmin";
import { listarFideicomisos } from "@/lib/fideicomisos";
import { prisma } from "@/lib/prisma";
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
  const pendientes = await prisma.kycSolicitud.count({ where: { estado: "PENDIENTE" } });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8">
          <h1 className="font-poppins text-4xl font-bold">Fideicomisos</h1>
          <p className="mt-2 text-slate-600">
            Cada fila es un proyecto de fideicomiso con su propio token. La verificación de inversores es común a toda la plataforma.
          </p>
        </div>

        <section className={`mb-8 rounded-2xl border p-6 ${pendientes > 0 ? "border-primary-300 bg-primary-50" : "border-slate-200 bg-white"}`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-poppins text-2xl font-bold">
                Verificaciones <AyudaTermino termino="claim" />
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-700">
                {pendientes === 0
                  ? "No hay verificaciones esperando revisión."
                  : pendientes === 1
                    ? "Hay 1 verificación esperando revisión."
                    : `Hay ${pendientes} verificaciones esperando revisión.`}{" "}
                Acá se miran los documentos. MetaMask no participa: solo firma después, cuando hay que emitir o desplegar. En producción, un proveedor de identidad puede hacer esta revisión. No reemplaza a MetaMask.
              </p>
            </div>
            <Link href="/admin/kyc" className="btn-primary">
              {pendientes > 0 ? "Revisar verificaciones" : "Ver la cola"}
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-4">
            <Link href="/admin/recuperacion" className="text-sm font-semibold text-primary-800 underline">
              Recuperar wallet
            </Link>
            <Link href="/propietaria" className="text-sm font-semibold text-primary-800 underline">
              Emisiones y agentes
            </Link>
          </div>
        </section>

        <AdminChainRole />

        <div className="mb-8 flex justify-end">
          <span className="inline-flex items-center">
            <Link href="/admin/fideicomisos/nuevo" className="btn-primary">
              Nuevo fideicomiso
            </Link>
            <AyudaTermino termino="trex-factory" />
          </span>
        </div>

        {fideicomisos.length === 0 ? (
          <p className="text-slate-600">Todavía no hay fideicomisos desplegados.</p>
        ) : (
          <ul className="grid gap-4">
            {fideicomisos.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.estado === "Borrador" ? `/admin/fideicomisos/nuevo?id=${item.id}` : `/admin/fideicomisos/${item.id}`}
                  className="card-clean block hover:border-primary-300"
                >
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
                      <dt className="text-slate-500">
                        Supply <AyudaTermino termino="supply" />
                      </dt>
                      <dd className="font-semibold">{item.supply}</dd>
                    </div>
                    {item.supplyMaxima && (
                      <div>
                        <dt className="text-slate-500">Supply máxima</dt>
                        <dd className="font-semibold">{item.supplyMaxima}</dd>
                      </div>
                    )}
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

      </div>
    </div>
  );
}
