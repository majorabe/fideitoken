import { auth } from "@/auth";
import { listarCatalogo } from "@/lib/catalogo";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CatalogoPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  const tarjetas = await listarCatalogo();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-6 py-12">
        <h1 className="font-poppins text-4xl font-bold">Fideicomisos</h1>
        <p className="mt-2 text-slate-600">Elegí un proyecto, mirá las condiciones e invertí si tu cuenta está activa.</p>
        {tarjetas.length === 0 ? (
          <p className="mt-8 text-slate-600">Todavía no hay fideicomisos abiertos.</p>
        ) : (
          <ul className="mt-8 grid gap-4">
            {tarjetas.map((item) => (
              <li key={item.id}>
                <Link href={`/fideicomisos/${item.id}`} className="card-clean block hover:border-primary-300">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-poppins text-xl font-bold">{item.nombre}</h2>
                      <p className="text-sm text-slate-500">{item.tipo}</p>
                    </div>
                    <p className="text-sm font-semibold text-primary-800">{item.rentabilidad}</p>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
                    <div><dt className="text-slate-500">Plazo</dt><dd>{item.plazo}</dd></div>
                    <div><dt className="text-slate-500">Valor por token</dt><dd>{item.valorToken}</dd></div>
                    <div><dt className="text-slate-500">Mínimo</dt><dd>{item.minimo}</dd></div>
                    <div>
                      <dt className="text-slate-500">Cupo</dt>
                      <dd>
                        {item.cupoTexto}
                        {item.cupo !== null && (
                          <span className="mt-1 block h-2 overflow-hidden rounded-full bg-slate-100">
                            <span className="block h-full bg-primary-700" style={{ width: `${item.cupo}%` }} />
                          </span>
                        )}
                      </dd>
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
