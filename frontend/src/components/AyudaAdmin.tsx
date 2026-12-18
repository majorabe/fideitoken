"use client";

import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { TERMINOS_AYUDA, esTerminoAyuda, type TerminoAyuda } from "@/lib/ayudaTerminos";

type AyudaContextValue = {
  abierta: boolean;
  abrir: (ancla?: string) => void;
  cerrar: () => void;
};

const AyudaContext = createContext<AyudaContextValue | null>(null);

export function esPantallaAdmin(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/propietaria" || pathname.startsWith("/propietaria/");
}

export function useAyuda() {
  const value = useContext(AyudaContext);
  if (!value) throw new Error("useAyuda tiene que usarse dentro de AyudaProvider");
  return value;
}

export function AyudaTermino({ termino }: { termino: TerminoAyuda }) {
  const { abrir } = useAyuda();
  const item = TERMINOS_AYUDA[termino];
  return (
    <button
      type="button"
      className="ml-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-primary-200 align-middle text-[10px] font-bold leading-none text-primary-700 hover:bg-primary-50"
      title={item.resumen}
      aria-label={`Ayuda: ${item.etiqueta}`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        abrir(termino);
      }}
    >
      ?
    </button>
  );
}

type Bloque =
  | { tipo: "h"; nivel: 2 | 3; texto: string; id: string }
  | { tipo: "p"; texto: string }
  | { tipo: "ul"; items: { texto: string; hecho: boolean | null }[] }
  | { tipo: "ol"; items: string[] };

function idDe(texto: string, explicito?: string) {
  if (explicito) return explicito;
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parsear(markdown: string): Bloque[] {
  const bloques: Bloque[] = [];
  const lineas = markdown.split(/\r?\n/);
  let i = 0;
  while (i < lineas.length) {
    const linea = lineas[i];
    const titulo = /^(#{2,3})\s+(.+?)(?:\s+\{#([a-z0-9-]+)\})?\s*$/.exec(linea);
    if (titulo) {
      bloques.push({
        tipo: "h",
        nivel: titulo[1].length === 2 ? 2 : 3,
        texto: titulo[2],
        id: idDe(titulo[2], titulo[3]),
      });
      i += 1;
      continue;
    }
    if (/^\d+\.\s+/.test(linea)) {
      const items: string[] = [];
      while (i < lineas.length && /^\d+\.\s+/.test(lineas[i])) {
        items.push(lineas[i].replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      bloques.push({ tipo: "ol", items });
      continue;
    }
    if (/^-\s+/.test(linea)) {
      const items: { texto: string; hecho: boolean | null }[] = [];
      while (i < lineas.length && /^-\s+/.test(lineas[i])) {
        const casilla = /^-\s+\[( |x|X)\]\s+(.*)$/.exec(lineas[i]);
        if (casilla) items.push({ texto: casilla[2], hecho: casilla[1].toLowerCase() === "x" });
        else items.push({ texto: lineas[i].replace(/^-\s+/, ""), hecho: null });
        i += 1;
      }
      bloques.push({ tipo: "ul", items });
      continue;
    }
    if (linea.trim() === "" || /^<!--/.test(linea.trim())) {
      i += 1;
      continue;
    }
    const texto = [linea.trim()];
    i += 1;
    while (i < lineas.length && lineas[i].trim() !== "" && !/^(#{2,3})\s+/.test(lineas[i]) && !/^-\s+/.test(lineas[i]) && !/^\d+\.\s+/.test(lineas[i])) {
      texto.push(lineas[i].trim());
      i += 1;
    }
    bloques.push({ tipo: "p", texto: texto.join(" ") });
  }
  return bloques;
}

function Inline({ texto }: { texto: string }) {
  const { abrir } = useAyuda();
  const nodos: React.ReactNode[] = [];
  const patron = /\[([^\]]+)\]\(#([a-z0-9-]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;
  let cursor = 0;
  let coincidencia = patron.exec(texto);
  let clave = 0;
  while (coincidencia) {
    if (coincidencia.index > cursor) nodos.push(texto.slice(cursor, coincidencia.index));
    if (coincidencia[1] && coincidencia[2]) {
      const id = coincidencia[2];
      const etiqueta = coincidencia[1];
      if (etiqueta === "?" && esTerminoAyuda(id)) {
        nodos.push(<AyudaTermino key={clave} termino={id} />);
      } else {
        nodos.push(
          <button
            key={clave}
            type="button"
            className="text-primary-800 underline"
            onClick={() => abrir(id)}
          >
            {etiqueta}
          </button>
        );
      }
    } else if (coincidencia[3]) {
      nodos.push(<strong key={clave}>{coincidencia[3]}</strong>);
    } else if (coincidencia[4]) {
      nodos.push(
        <code key={clave} className="rounded bg-primary-50 px-1 text-[0.85em]">
          {coincidencia[4]}
        </code>
      );
    }
    cursor = coincidencia.index + coincidencia[0].length;
    clave += 1;
    coincidencia = patron.exec(texto);
  }
  if (cursor < texto.length) nodos.push(texto.slice(cursor));
  return <>{nodos}</>;
}

function MarkdownAyuda({ markdown }: { markdown: string }) {
  const bloques = useMemo(() => parsear(markdown), [markdown]);
  return (
    <div className="space-y-3 text-sm leading-6 text-slate-700">
      {bloques.map((bloque, index) => {
        if (bloque.tipo === "h" && bloque.nivel === 2) {
          return (
            <h2 key={index} id={`ayuda-${bloque.id}`} data-ayuda={bloque.id} className="pt-4 font-poppins text-lg font-bold text-slate-900">
              {bloque.texto}
            </h2>
          );
        }
        if (bloque.tipo === "h") {
          return (
            <h3 key={index} id={`ayuda-${bloque.id}`} data-ayuda={bloque.id} className="pt-2 font-poppins text-base font-semibold text-slate-900">
              {bloque.texto}
            </h3>
          );
        }
        if (bloque.tipo === "ul") {
          return (
            <ul key={index} className="space-y-2">
              {bloque.items.map((item) => (
                <li key={item.texto} className="flex gap-2">
                  {item.hecho === null ? (
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-400" />
                  ) : (
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-300 text-[10px] text-slate-500">
                      {item.hecho ? "✓" : ""}
                    </span>
                  )}
                  <span>
                    <Inline texto={item.texto} />
                  </span>
                </li>
              ))}
            </ul>
          );
        }
        if (bloque.tipo === "ol") {
          return (
            <ol key={index} className="list-decimal space-y-2 pl-5">
              {bloque.items.map((item) => (
                <li key={item}>
                  <Inline texto={item} />
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p key={index}>
            <Inline texto={bloque.texto} />
          </p>
        );
      })}
    </div>
  );
}

export function AyudaProvider({ markdown, children }: { markdown: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const admin = esPantallaAdmin(pathname);
  const [abierta, setAbierta] = useState(false);
  const [ancla, setAncla] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const tituloId = useId();

  function abrir(destino?: string) {
    setAncla(destino ?? null);
    setAbierta(true);
  }

  function cerrar() {
    setAbierta(false);
  }

  useEffect(() => {
    if (!admin) setAbierta(false);
  }, [admin, pathname]);

  useEffect(() => {
    if (!abierta) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setAbierta(false);
    }
    document.addEventListener("keydown", onKey);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = anterior;
    };
  }, [abierta]);

  useEffect(() => {
    if (!abierta || !ancla) return;
    const nodo = panel.current?.querySelector<HTMLElement>(`[data-ayuda="${ancla}"]`);
    nodo?.scrollIntoView({ block: "start" });
  }, [abierta, ancla, markdown]);

  return (
    <AyudaContext.Provider value={{ abierta, abrir, cerrar }}>
      {children}
      {admin && abierta && (
        <div className="fixed inset-0 z-[60]">
          <button type="button" className="absolute inset-0 bg-slate-900/30" aria-label="Cerrar ayuda" onClick={cerrar} />
          <aside
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={tituloId}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id={tituloId} className="font-poppins text-lg font-bold">
                Ayuda
              </h2>
              <button
                type="button"
                onClick={cerrar}
                className="rounded-full px-3 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                Cerrar
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <MarkdownAyuda markdown={markdown} />
            </div>
          </aside>
        </div>
      )}
    </AyudaContext.Provider>
  );
}

export function BotonAyudaNavbar() {
  const pathname = usePathname();
  const { abrir, abierta, cerrar } = useAyuda();
  if (!esPantallaAdmin(pathname)) return null;
  return (
    <button
      type="button"
      onClick={() => (abierta ? cerrar() : abrir())}
      className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      aria-label="Ayuda"
      title="Ayuda"
      aria-expanded={abierta}
    >
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-800">
        ?
      </span>
      Ayuda
    </button>
  );
}
