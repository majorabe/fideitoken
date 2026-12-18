"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MONEDAS,
  PAISES_ALTA,
  TIPOS_ACTIVO,
  type DatosAlta,
  nombrePais,
  nombreTipo,
  validarAlta,
  validarPaso,
} from "@/lib/altaFideicomiso";
import { formatCantidadIngresada, shortAddress } from "@/utils/formatting";

const PASOS = ["Datos", "Token", "Reglas", "Roles", "Resumen"];

function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold">
      {etiqueta}
      <div className="mt-1 font-normal">{children}</div>
    </label>
  );
}

export function AltaFideicomiso({ inicial }: { inicial: DatosAlta }) {
  const router = useRouter();
  const [datos, setDatos] = useState(inicial);
  const [paso, setPaso] = useState(0);
  const [contrato, setContrato] = useState<File | null>(null);
  const [prospecto, setProspecto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  function cambiar<K extends keyof DatosAlta>(clave: K, valor: DatosAlta[K]) {
    setDatos((actual) => ({ ...actual, [clave]: valor }));
  }

  async function guardar(origen: DatosAlta, exigir?: number) {
    const form = new FormData();
    form.set("datos", JSON.stringify(origen));
    if (exigir) form.set("paso", String(exigir));
    if (contrato) form.set("contrato", contrato);
    if (prospecto) form.set("prospecto", prospecto);
    const response = await fetch("/api/fideicomisos/borrador", { method: "POST", body: form });
    const body = (await response.json()) as { error?: string; datos?: DatosAlta };
    if (!response.ok || !body.datos) throw new Error(body.error || "No se pudo guardar el borrador.");
    setDatos(body.datos);
    setContrato(null);
    setProspecto(null);
    router.replace(`/admin/fideicomisos/nuevo?id=${body.datos.id}`);
    return body.datos;
  }

  async function alSiguiente() {
    const origen = paso === 0 && !datos.nombreToken.trim() ? { ...datos, nombreToken: datos.nombre.trim() } : datos;
    if (origen !== datos) setDatos(origen);
    const fallo = validarPaso(paso + 1, origen, Boolean(contrato) || Boolean(origen.contratoNombre));
    if (fallo) {
      setError(fallo);
      setAviso(null);
      return;
    }
    setOcupado(true);
    setError(null);
    try {
      await guardar(origen, paso + 1);
      setPaso((actual) => actual + 1);
      setAviso(null);
    } catch (causa) {
      setError(causa instanceof Error ? causa.message : "No se pudo guardar el borrador.");
    } finally {
      setOcupado(false);
    }
  }

  async function alBorrador() {
    setOcupado(true);
    setError(null);
    try {
      await guardar(datos);
      setAviso("Borrador guardado. Podés seguir después desde la lista.");
    } catch (causa) {
      setError(causa instanceof Error ? causa.message : "No se pudo guardar el borrador.");
      setAviso(null);
    } finally {
      setOcupado(false);
    }
  }

  async function desplegar() {
    const fallo = validarAlta(datos, Boolean(contrato) || Boolean(datos.contratoNombre));
    if (fallo) {
      setError(fallo);
      return;
    }
    setOcupado(true);
    setError(null);
    try {
      const guardado = await guardar(datos);
      const response = await fetch("/api/fideicomisos/borrador/desplegar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: guardado.id }),
      });
      const body = (await response.json()) as { error?: string; fideicomiso?: { id: string } };
      if (!response.ok || !body.fideicomiso) throw new Error(body.error || "No se pudo desplegar.");
      router.push(`/admin/fideicomisos/${body.fideicomiso.id}`);
      router.refresh();
    } catch (causa) {
      setError(causa instanceof Error ? causa.message : "No se pudo desplegar.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/admin" className="text-sm text-primary-800 underline">
        Volver a fideicomisos
      </Link>
      <h1 className="mt-4 font-poppins text-4xl font-bold">Nuevo fideicomiso</h1>
      <p className="mt-2 text-slate-600">
        Los datos del contrato quedan en la base. El token se despliega al final, con la TREX Factory.
      </p>

      <ol className="mt-6 flex flex-wrap gap-2">
        {PASOS.map((nombre, indice) => (
          <li key={nombre}>
            <button
              type="button"
              disabled={indice > paso}
              onClick={() => indice < paso && setPaso(indice)}
              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                indice === paso ? "bg-primary-700 text-white" : "bg-white text-primary-800 ring-1 ring-primary-200"
              } disabled:cursor-default disabled:opacity-60`}
            >
              {indice + 1}. {nombre}
            </button>
          </li>
        ))}
      </ol>

      <form
        className="card-clean mt-6 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (paso < 4) void alSiguiente();
          else void desplegar();
        }}
      >
        {paso < 4 && <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>}
        {paso === 0 && (
          <>
            <Campo etiqueta="Nombre">
              <input className="w-full" value={datos.nombre} onChange={(event) => cambiar("nombre", event.target.value)} required minLength={2} maxLength={80} />
            </Campo>
            <Campo etiqueta="Tipo de activo">
              <select className="w-full" value={datos.tipoActivo} onChange={(event) => cambiar("tipoActivo", event.target.value as DatosAlta["tipoActivo"])} required>
                <option value="">Elegir</option>
                {TIPOS_ACTIVO.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Fiduciario">
              <input className="w-full" value={datos.fiduciario} onChange={(event) => cambiar("fiduciario", event.target.value)} required minLength={2} />
            </Campo>
            <Campo etiqueta="Fiduciante">
              <input className="w-full" value={datos.fiduciante} onChange={(event) => cambiar("fiduciante", event.target.value)} required minLength={2} />
            </Campo>
            <Campo etiqueta="Beneficiarios">
              <textarea className="w-full" rows={3} value={datos.beneficiarios} onChange={(event) => cambiar("beneficiarios", event.target.value)} required minLength={2} />
            </Campo>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="CUIT">
                <input className="w-full" placeholder="30-12345678-1" value={datos.cuit} onChange={(event) => cambiar("cuit", event.target.value)} required pattern={"\\d{2}-?\\d{8}-?\\d"} title="11 dígitos, con o sin guiones" />
              </Campo>
              <Campo etiqueta="Número de contrato">
                <input className="w-full" value={datos.numeroContrato} onChange={(event) => cambiar("numeroContrato", event.target.value)} required />
              </Campo>
              <Campo etiqueta="Inicio">
                <input className="w-full" type="date" value={datos.fechaInicio} onChange={(event) => cambiar("fechaInicio", event.target.value)} required />
              </Campo>
              <Campo etiqueta="Vencimiento">
                <input className="w-full" type="date" value={datos.fechaVencimiento} onChange={(event) => cambiar("fechaVencimiento", event.target.value)} required />
              </Campo>
            </div>
            <Campo etiqueta="Moneda de referencia">
              <select className="w-full" value={datos.moneda} onChange={(event) => cambiar("moneda", event.target.value as DatosAlta["moneda"])} required>
                {MONEDAS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Descripción">
              <textarea className="w-full" rows={4} value={datos.descripcion} onChange={(event) => cambiar("descripcion", event.target.value)} required minLength={10} />
            </Campo>
            <Campo etiqueta="Contrato (PDF)">
              <input type="file" accept="application/pdf" required={!datos.contratoNombre} onChange={(event) => setContrato(event.target.files?.[0] ?? null)} />
              <p className="mt-1 text-xs text-slate-500">{contrato?.name || datos.contratoNombre || "Todavía no hay contrato."}</p>
            </Campo>
            <Campo etiqueta="Prospecto (PDF, opcional)">
              <input type="file" accept="application/pdf" onChange={(event) => setProspecto(event.target.files?.[0] ?? null)} />
              <p className="mt-1 text-xs text-slate-500">{prospecto?.name || datos.prospectoNombre || "Sin prospecto."}</p>
            </Campo>
          </>
        )}

        {paso === 1 && (
          <>
            <Campo etiqueta="Nombre del token">
              <input className="w-full" value={datos.nombreToken} onChange={(event) => cambiar("nombreToken", event.target.value)} required minLength={2} maxLength={64} />
            </Campo>
            <Campo etiqueta="Símbolo">
              <input className="w-full uppercase" value={datos.simbolo} onChange={(event) => cambiar("simbolo", event.target.value.toUpperCase())} required minLength={2} maxLength={8} pattern="[A-Za-z0-9]{2,8}" title="De 2 a 8 letras o números" />
            </Campo>
            <Campo etiqueta="Decimales">
              <input
                className="w-full"
                type="number"
                min={0}
                max={18}
                value={datos.decimales}
                required
                onChange={(event) => cambiar("decimales", Number(event.target.value))}
              />
              <p className="mt-1 text-xs text-slate-500">18 permite fracciones. 0 es para unidades enteras.</p>
            </Campo>
            <Campo etiqueta="Supply máxima">
              <input className="w-full" value={datos.supplyMaxima} onChange={(event) => cambiar("supplyMaxima", event.target.value)} required />
            </Campo>
            <Campo etiqueta="Valor nominal por token">
              <input className="w-full" value={datos.valorNominal} onChange={(event) => cambiar("valorNominal", event.target.value)} required />
            </Campo>
            <Campo etiqueta={`Monto objetivo (${datos.moneda || "moneda"})`}>
              <input className="w-full" value={datos.montoObjetivo} onChange={(event) => cambiar("montoObjetivo", event.target.value)} required />
            </Campo>
          </>
        )}

        {paso === 2 && (
          <>
            <Campo etiqueta="Máximo de inversores">
              <input
                className="w-full"
                type="number"
                min={1}
                max={300}
                value={datos.maxInversores}
                required
                onChange={(event) => cambiar("maxInversores", Number(event.target.value))}
              />
            </Campo>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Mínimo por inversor (tokens)">
                <input className="w-full" value={datos.minimoInversor} onChange={(event) => cambiar("minimoInversor", event.target.value)} required />
              </Campo>
              <Campo etiqueta="Máximo por inversor (tokens)">
                <input className="w-full" value={datos.maximoInversor} onChange={(event) => cambiar("maximoInversor", event.target.value)} required />
              </Campo>
            </div>
            <fieldset>
              <legend className="text-sm font-semibold">Países permitidos <span className="text-primary-700">*</span></legend>
              <div className="mt-2 flex flex-wrap gap-3">
                {PAISES_ALTA.map((item) => (
                  <label key={item.codigo} className="flex items-center gap-2 text-sm font-normal">
                    <input
                      type="checkbox"
                      checked={datos.paises.includes(item.codigo)}
                      onChange={() =>
                        cambiar(
                          "paises",
                          datos.paises.includes(item.codigo)
                            ? datos.paises.filter((codigo) => codigo !== item.codigo)
                            : [...datos.paises, item.codigo]
                        )
                      }
                    />
                    {item.nombre}
                  </label>
                ))}
              </div>
            </fieldset>
            <Campo etiqueta="Lock-up (días desde el inicio)">
              <input
                className="w-full"
                type="number"
                min={0}
                max={3650}
                value={datos.lockupDias}
                required
                onChange={(event) => cambiar("lockupDias", Number(event.target.value))}
              />
              <p className="mt-1 text-xs text-slate-500">0 deja las transferencias habilitadas desde el primer día.</p>
            </Campo>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={datos.transferenciasEntreInversores}
                onChange={(event) => cambiar("transferenciasEntreInversores", event.target.checked)}
              />
              Permite transferencias entre inversores
            </label>
          </>
        )}

        {paso === 3 && (
          <>
            <Campo etiqueta="Owner">
              <input className="w-full font-mono" value={datos.owner} onChange={(event) => cambiar("owner", event.target.value)} required pattern="0x[a-fA-F0-9]{40}" title="Dirección de 20 bytes" />
              <p className="mt-1 text-xs text-slate-500">Por defecto, la cuenta 0 de Anvil. La factory igual la firma esa cuenta.</p>
            </Campo>
            <Campo etiqueta="Agentes">
              <textarea
                className="w-full font-mono"
                rows={3}
                value={datos.agentes.join("\n")}
                required
                onChange={(event) => cambiar("agentes", event.target.value.split("\n"))}
              />
              <p className="mt-1 text-xs text-slate-500">Una dirección por línea. Por defecto, la cuenta 1.</p>
            </Campo>
            <Campo etiqueta="Trusted Issuer">
              <input className="w-full font-mono" value={datos.trustedIssuer} onChange={(event) => cambiar("trustedIssuer", event.target.value)} required pattern="0x[a-fA-F0-9]{40}" title="Dirección de 20 bytes" />
              <p className="mt-1 text-xs text-slate-500">
                Por defecto, la cuenta 2. En la cadena se registra el emisor de claims de la plataforma, que valida el KYC.
              </p>
            </Campo>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={datos.claimKyc} required onChange={(event) => cambiar("claimKyc", event.target.checked)} />
              Claim requerido: KYC (obligatorio)
            </label>
          </>
        )}

        {paso === 4 && (
          <div className="space-y-4 text-sm">
            <section>
              <h2 className="font-poppins text-lg font-bold">Fideicomiso</h2>
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                <div><dt className="text-slate-500">Nombre</dt><dd>{datos.nombre}</dd></div>
                <div><dt className="text-slate-500">Activo</dt><dd>{nombreTipo(datos.tipoActivo)}</dd></div>
                <div><dt className="text-slate-500">Fiduciario</dt><dd>{datos.fiduciario}</dd></div>
                <div><dt className="text-slate-500">Fiduciante</dt><dd>{datos.fiduciante}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Beneficiarios</dt><dd>{datos.beneficiarios}</dd></div>
                <div><dt className="text-slate-500">CUIT</dt><dd>{datos.cuit}</dd></div>
                <div><dt className="text-slate-500">Contrato</dt><dd>{datos.numeroContrato}</dd></div>
                <div><dt className="text-slate-500">Vigencia</dt><dd>{datos.fechaInicio} → {datos.fechaVencimiento}</dd></div>
                <div><dt className="text-slate-500">Moneda</dt><dd>{datos.moneda}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Descripción</dt><dd>{datos.descripcion}</dd></div>
                <div>
                  <dt className="text-slate-500">PDF del contrato</dt>
                  <dd>{datos.id && datos.contratoNombre ? <a className="text-primary-800 underline" href={`/api/fideicomisos/borrador/archivo?id=${datos.id}&cual=contrato`}>{datos.contratoNombre}</a> : datos.contratoNombre || "Pendiente"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Prospecto</dt>
                  <dd>{datos.id && datos.prospectoNombre ? <a className="text-primary-800 underline" href={`/api/fideicomisos/borrador/archivo?id=${datos.id}&cual=prospecto`}>{datos.prospectoNombre}</a> : datos.prospectoNombre || "Sin prospecto"}</dd>
                </div>
              </dl>
            </section>
            <section>
              <h2 className="font-poppins text-lg font-bold">Token</h2>
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                <div><dt className="text-slate-500">Nombre</dt><dd>{datos.nombreToken}</dd></div>
                <div><dt className="text-slate-500">Símbolo</dt><dd>{datos.simbolo}</dd></div>
                <div><dt className="text-slate-500">Decimales</dt><dd>{datos.decimales}</dd></div>
                <div><dt className="text-slate-500">Supply máxima</dt><dd>{formatCantidadIngresada(datos.supplyMaxima)}</dd></div>
                <div><dt className="text-slate-500">Valor nominal</dt><dd>{formatCantidadIngresada(datos.valorNominal)} {datos.moneda}</dd></div>
                <div><dt className="text-slate-500">Monto objetivo</dt><dd>{formatCantidadIngresada(datos.montoObjetivo)} {datos.moneda}</dd></div>
              </dl>
            </section>
            <section>
              <h2 className="font-poppins text-lg font-bold">Reglas</h2>
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                <div><dt className="text-slate-500">Inversores</dt><dd>hasta {datos.maxInversores}</dd></div>
                <div><dt className="text-slate-500">Por inversor</dt><dd>{formatCantidadIngresada(datos.minimoInversor)} – {formatCantidadIngresada(datos.maximoInversor)}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Países</dt><dd>{datos.paises.map(nombrePais).join(", ")}</dd></div>
                <div><dt className="text-slate-500">Lock-up</dt><dd>{datos.lockupDias === 0 ? "Sin bloqueo" : `${datos.lockupDias} días`}</dd></div>
                <div><dt className="text-slate-500">Entre inversores</dt><dd>{datos.transferenciasEntreInversores ? "Permitidas" : "No permitidas"}</dd></div>
              </dl>
            </section>
            <section>
              <h2 className="font-poppins text-lg font-bold">Roles</h2>
              <dl className="mt-2 grid gap-2">
                <div><dt className="text-slate-500">Owner</dt><dd className="font-mono" title={datos.owner}>{shortAddress(datos.owner)}</dd></div>
                <div><dt className="text-slate-500">Agentes</dt><dd className="font-mono">{datos.agentes.filter(Boolean).map((item) => shortAddress(item)).join(", ")}</dd></div>
                <div><dt className="text-slate-500">Trusted Issuer</dt><dd className="font-mono" title={datos.trustedIssuer}>{shortAddress(datos.trustedIssuer)}</dd></div>
                <div><dt className="text-slate-500">Claim</dt><dd>{datos.claimKyc ? "KYC" : "Ninguno"}</dd></div>
              </dl>
            </section>
          </div>
        )}

        {error && <p className="text-sm text-red-700">{error}</p>}
        {aviso && <p className="text-sm text-emerald-800">{aviso}</p>}

        <div className="flex flex-wrap gap-3">
          {paso > 0 && (
            <button type="button" className="btn-secondary" disabled={ocupado} onClick={() => setPaso((actual) => actual - 1)}>
              Atrás
            </button>
          )}
          <button type="button" className="btn-secondary" disabled={ocupado} onClick={() => void alBorrador()}>
            Guardar borrador
          </button>
          {paso < 4 ? (
            <button type="submit" className="btn-primary" disabled={ocupado}>
              {ocupado ? "Guardando…" : "Siguiente"}
            </button>
          ) : (
            <button type="submit" className="btn-primary" disabled={ocupado}>
              {ocupado ? "Desplegando…" : "Desplegar"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
