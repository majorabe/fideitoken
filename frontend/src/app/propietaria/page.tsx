import { auth } from "@/auth";
import { EmisionForm } from "@/components/EmisionForm";
import { RolesForm } from "@/components/RolesForm";
import { listarFideicomisos } from "@/lib/fideicomisos";
import { shortAddress } from "@/utils/formatting";
import { AyudaTermino } from "@/components/AyudaAdmin";
import { leerRoles } from "@/lib/roles";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function PropietariaPage({ searchParams }: { searchParams: { id?: string } }) {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil !== "ADMIN") redirect("/cuenta");

  const fideicomisos = await listarFideicomisos();
  const elegido = fideicomisos.find((item) => item.id === searchParams.id) ?? fideicomisos[0];
  const roles = elegido ? await leerRoles(elegido.token) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="mb-8">
          <h1 className="font-poppins text-4xl font-bold">Propietaria</h1>
            <p className="mt-2 text-slate-600">
              Seguís en la sesión de Administración. Esta pantalla es el trabajo de la propietaria: la cuenta 0 de Anvil, desde MetaMask, despliega y cambia agentes.
              <AyudaTermino termino="trex-factory" />
            </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <EmisionForm />
          <section className="card-clean">
            <h2 className="font-poppins text-xl font-bold">Emisiones creadas</h2>
            {fideicomisos.length === 0 ? (
              <p className="mt-3 text-slate-600">Todavía no hay emisiones.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {fideicomisos.map((item) => (
                  <li key={item.id}>
                    <Link href={`/propietaria?id=${item.id}`} className="font-semibold text-primary-800 underline">
                      {item.nombre}
                    </Link>
                    <p className="text-sm text-slate-600">
                      {item.simbolo} · {item.estado} · supply {item.supply}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {elegido && roles && (
          <section className="card-clean mt-8 space-y-4">
            <h2 className="font-poppins text-xl font-bold">Roles de {elegido.nombre}</h2>
            <p className="text-sm text-slate-600" title="Puede operar el token (emitir, congelar, recuperar)">
              {roles.agenteCuenta1
                ? "La cuenta 1 puede operar el token (emitir, congelar, recuperar)."
                : "La cuenta 1 no puede operar el token."}
            </p>
            <div>
              <p className="text-sm font-semibold">Emisores de confianza</p>
              {roles.emisores.length === 0 ? (
                <p className="text-sm text-slate-600">Ninguno.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {roles.emisores.map((item) => (
                    <li key={item} className="font-mono text-sm" title={item}>
                      {shortAddress(item)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="text-sm">
              <span className="font-semibold">Topics requeridos: </span>
              {roles.topics.length > 0 ? roles.topics.join(", ") : "ninguno"}
            </p>
            <RolesForm id={elegido.id} />
          </section>
        )}

        <Link href="/admin" className="mt-8 inline-flex text-sm text-primary-800 underline">
          Volver a fideicomisos
        </Link>
      </div>
    </div>
  );
}
