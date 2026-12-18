import { auth } from "@/auth";
import { AdminChainRole } from "@/components/AdminChainRole";
import { CongelarInversor } from "@/components/CongelarInversor";
import { CrearDistribucion } from "@/components/CrearDistribucion";
import { OperacionesFideicomiso } from "@/components/OperacionesFideicomiso";
import { PausarToken } from "@/components/PausarToken";
import { ReglasFideicomiso } from "@/components/ReglasFideicomiso";
import { listarDistribuciones } from "@/lib/distribuciones";
import { obtenerFideicomiso } from "@/lib/fideicomisos";
import { historial, leerReglas } from "@/lib/reglas";
import { nombrePais, nombreTipo } from "@/lib/altaFideicomiso";
import { formatCantidadIngresada, shortAddress } from "@/utils/formatting";
import { AyudaTermino } from "@/components/AyudaAdmin";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

const TABS = [
  ["resumen", "Resumen"],
  ["clases", "Clases"],
  ["inversores", "Inversores"],
  ["desbloqueo", "Desbloqueo"],
  ["distribuciones", "Distribuciones"],
  ["operaciones", "Operaciones"],
  ["cumplimiento", "Cumplimiento"],
] as const;

type Tab = (typeof TABS)[number][0];

function esTab(value: string | undefined): value is Tab {
  return TABS.some(([id]) => id === value);
}

export default async function FideicomisoPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { tab?: string };
}) {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil !== "ADMIN") redirect("/cuenta");

  const fideicomiso = await obtenerFideicomiso(params.id);
  if (!fideicomiso) notFound();
  if (fideicomiso.estado === "Borrador") redirect(`/admin/fideicomisos/nuevo?id=${fideicomiso.id}`);
  const tab: Tab = esTab(searchParams.tab) ? searchParams.tab : "resumen";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-6">
          <p className="text-sm text-slate-500">{fideicomiso.simbolo}</p>
          <h1 className="font-poppins text-4xl font-bold">{fideicomiso.nombre}</h1>
          <Link href={`/admin/fideicomisos/${fideicomiso.id}/suscripciones`} className="mt-2 inline-block text-sm text-primary-800 underline">
            Suscripciones
          </Link>
        </div>

        <AdminChainRole />

        <nav className="mb-8 flex flex-wrap gap-2">
          {TABS.map(([id, label]) => (
            <Link
              key={id}
              href={`/admin/fideicomisos/${fideicomiso.id}?tab=${id}`}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                tab === id ? "bg-primary-700 text-white" : "bg-white text-primary-800 ring-1 ring-primary-200"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        {tab === "resumen" && (
          <section className="card-clean">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500">Estado</dt>
                <dd className="font-semibold">{fideicomiso.estado}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">
                  Supply <AyudaTermino termino="supply" />
                </dt>
                <dd className="font-semibold">
                  {fideicomiso.supply} <AyudaTermino termino="wei-decimales" />
                </dd>
              </div>
              {fideicomiso.supplyMaxima && (
                <div>
                  <dt className="text-sm text-slate-500">Supply máxima</dt>
                  <dd className="font-semibold">{fideicomiso.supplyMaxima}</dd>
                </div>
              )}
              <div>
                <dt className="text-sm text-slate-500">Inversores</dt>
                <dd className="font-semibold">{fideicomiso.inversores}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Clase</dt>
                <dd className="font-semibold">{fideicomiso.clase}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-sm text-slate-500">Token</dt>
                <dd className="font-mono text-sm" title={fideicomiso.token}>{shortAddress(fideicomiso.token)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-sm text-slate-500">
                  Identity Registry <AyudaTermino termino="identity-registry" />
                </dt>
                <dd className="font-mono text-sm" title={fideicomiso.identityRegistry}>{shortAddress(fideicomiso.identityRegistry)}</dd>
              </div>
              {fideicomiso.txHash && (
                <div className="sm:col-span-2">
                  <dt className="text-sm text-slate-500">Despliegue</dt>
                  <dd className="break-all font-mono text-sm">{fideicomiso.txHash}</dd>
                </div>
              )}
            </dl>
            {fideicomiso.ficha && (
              <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
                <div>
                  <dt className="text-sm text-slate-500">Tipo de activo</dt>
                  <dd className="font-semibold">{nombreTipo(fideicomiso.ficha.tipoActivo)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Moneda</dt>
                  <dd className="font-semibold">{fideicomiso.ficha.moneda}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Fiduciario</dt>
                  <dd>{fideicomiso.ficha.fiduciario}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Fiduciante</dt>
                  <dd>{fideicomiso.ficha.fiduciante}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-sm text-slate-500">Beneficiarios</dt>
                  <dd>{fideicomiso.ficha.beneficiarios}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">CUIT</dt>
                  <dd>{fideicomiso.ficha.cuit}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Número de contrato</dt>
                  <dd>{fideicomiso.ficha.numeroContrato}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Inicio</dt>
                  <dd>{fideicomiso.ficha.fechaInicio}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Vencimiento</dt>
                  <dd>{fideicomiso.ficha.fechaVencimiento}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-sm text-slate-500">Descripción</dt>
                  <dd>{fideicomiso.ficha.descripcion}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Valor nominal</dt>
                  <dd>{formatCantidadIngresada(fideicomiso.ficha.valorNominal)} {fideicomiso.ficha.moneda}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Monto objetivo</dt>
                  <dd>{formatCantidadIngresada(fideicomiso.ficha.montoObjetivo)} {fideicomiso.ficha.moneda}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Por inversor</dt>
                  <dd>
                    {formatCantidadIngresada(fideicomiso.ficha.minimoInversor)} – {formatCantidadIngresada(fideicomiso.ficha.maximoInversor)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Países</dt>
                  <dd>
                    {fideicomiso.ficha.paises
                      .split(",")
                      .filter(Boolean)
                      .map((codigo) => nombrePais(Number(codigo)))
                      .join(", ")}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Lock-up</dt>
                  <dd>{fideicomiso.ficha.lockupDias === 0 ? "Sin bloqueo" : `${fideicomiso.ficha.lockupDias} días`}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Entre inversores</dt>
                  <dd>{fideicomiso.ficha.transferenciasEntreInversores ? "Permitidas" : "No permitidas"}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Owner</dt>
                  <dd className="font-mono" title={fideicomiso.ficha.owner}>{shortAddress(fideicomiso.ficha.owner)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Trusted Issuer</dt>
                  <dd className="font-mono" title={fideicomiso.ficha.trustedIssuer}>{shortAddress(fideicomiso.ficha.trustedIssuer)}</dd>
                </div>
                {fideicomiso.ficha.contratoNombre && (
                  <div>
                    <dt className="text-sm text-slate-500">Contrato</dt>
                    <dd>
                      <a className="text-primary-800 underline" href={`/api/fideicomisos/borrador/archivo?id=${fideicomiso.id}&cual=contrato`}>
                        {fideicomiso.ficha.contratoNombre}
                      </a>
                    </dd>
                  </div>
                )}
                {fideicomiso.ficha.prospectoNombre && (
                  <div>
                    <dt className="text-sm text-slate-500">Prospecto</dt>
                    <dd>
                      <a className="text-primary-800 underline" href={`/api/fideicomisos/borrador/archivo?id=${fideicomiso.id}&cual=prospecto`}>
                        {fideicomiso.ficha.prospectoNombre}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </section>
        )}

        {tab === "clases" && (
          <section className="card-clean">
            <h2 className="font-poppins text-xl font-bold">Clases de este token</h2>
            <p className="mt-2 text-slate-600">
              Clase leída para {fideicomiso.token}: {fideicomiso.clase}.
            </p>
            <p className="mt-4 text-slate-600">
              El alta de clases nuevas sigue en construcción. Cuando esté, queda atada a este token.
            </p>
          </section>
        )}

        {tab === "inversores" && (
          <section className="space-y-4">
            <h2 className="font-poppins text-xl font-bold">
              Inversores de este registro <AyudaTermino termino="onchainid" />
            </h2>
            {fideicomiso.registrados.length === 0 ? (
              <p className="text-slate-600">Este fideicomiso todavía no tiene inversores en su registro.</p>
            ) : (
              <ul className="grid gap-3">
                {fideicomiso.registrados.map((inversor) => (
                  <li key={inversor.wallet} className="card-clean">
                    <p className="font-semibold">{inversor.nombre || "Sin nombre en la plataforma"}</p>
                    <p className="text-sm text-slate-600">{inversor.email || "Sin email asociado"}</p>
                    <p className="mt-2 font-mono text-sm" title={inversor.wallet}>{shortAddress(inversor.wallet)}</p>
                    <p className="mt-2 text-sm">
                      Saldo {inversor.saldo} {fideicomiso.simbolo}
                      {inversor.habilitado ? " · Habilitado" : ""}
                      {inversor.congelado ? " · Congelada" : ""}
                    </p>
                    <CongelarInversor id={fideicomiso.id} wallet={inversor.wallet} congelado={inversor.congelado} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === "desbloqueo" && (
          <section className="card-clean">
            <h2 className="font-poppins text-xl font-bold">Desbloqueo</h2>
            <p className="mt-2 font-mono text-sm text-slate-600" title={fideicomiso.token}>{shortAddress(fideicomiso.token)}</p>
            <p className="mt-4 text-slate-600">
              Los cronogramas de desbloqueo de este fideicomiso siguen en construcción.
            </p>
          </section>
        )}

        {tab === "distribuciones" && (
          <div className="space-y-6">
            <CrearDistribucion id={fideicomiso.id} simbolo={fideicomiso.simbolo} />
            <ListaDistribuciones token={fideicomiso.token} />
          </div>
        )}

        {tab === "operaciones" && (
          <div className="space-y-6">
            <PausarToken id={fideicomiso.id} pausado={fideicomiso.estado === "Pausado"} />
            <OperacionesFideicomiso
              id={fideicomiso.id}
              simbolo={fideicomiso.simbolo}
              inversores={fideicomiso.registrados.map((item) => ({
                wallet: item.wallet,
                nombre: item.nombre,
                email: item.email,
              }))}
            />
            <section className="card-clean">
              <h2 className="font-poppins text-xl font-bold">Transferencias de este token</h2>
              <HistorialToken token={fideicomiso.token} />
            </section>
          </div>
        )}

        {tab === "cumplimiento" && <ReglasPanel id={fideicomiso.id} token={fideicomiso.token} />}

        <Link href="/admin" className="mt-8 inline-flex text-sm text-primary-800 underline">
          Volver a fideicomisos
        </Link>
      </div>
    </div>
  );
}

async function ListaDistribuciones({ token }: { token: string }) {
  const filas = await listarDistribuciones(token);
  if (filas.length === 0) return <p className="text-slate-600">Todavía no hay distribuciones de este fideicomiso.</p>;
  return (
    <ul className="grid gap-3">
      {filas.map((item) => (
        <li key={item.id} className="card-clean text-sm">
          <p className="font-semibold">Distribución {item.id}</p>
          <p className="mt-1">
            {item.monto} USDC · reclamado {item.reclamadoTotal} · bloque {item.bloque}
          </p>
        </li>
      ))}
    </ul>
  );
}

async function ReglasPanel({ id, token }: { id: string; token: string }) {
  const reglas = await leerReglas(token);
  return <ReglasFideicomiso id={id} inicial={reglas} />;
}

async function HistorialToken({ token }: { token: string }) {
  const movimientos = await historial(token);
  if (movimientos.length === 0) return <p className="mt-2 text-slate-600">Todavía no hay transferencias.</p>;
  return (
    <ul className="mt-4 space-y-3 text-sm">
      {movimientos.map((item) => (
        <li key={`${item.hash}-${item.hacia}`} className="border-t border-primary-100 pt-3">
          <p>
            {item.cantidad} · {shortAddress(item.desde)} → {shortAddress(item.hacia)}
          </p>
          <p className="break-all font-mono text-slate-500">{item.hash}</p>
        </li>
      ))}
    </ul>
  );
}
