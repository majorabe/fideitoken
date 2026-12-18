"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

type Aviso = { id: string; titulo: string; cuerpo: string; href: string; leida: boolean };

export function CampanaAvisos() {
  const { data } = useSession();
  const [abierta, setAbierta] = useState(false);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const inversor = data?.user?.perfil === "INVERSOR";

  useEffect(() => {
    if (!inversor) return;
    void fetch("/api/avisos")
      .then((response) => response.json())
      .then((body: { avisos?: Aviso[] }) => setAvisos(body.avisos ?? []))
      .catch(() => setAvisos([]));
  }, [inversor, abierta]);

  if (!inversor) return null;
  const sinLeer = avisos.filter((item) => !item.leida).length;

  async function marcar() {
    await fetch("/api/avisos", { method: "POST" });
    setAvisos((actual) => actual.map((item) => ({ ...item, leida: true })));
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50"
        aria-label="Notificaciones"
        onClick={() => setAbierta((actual) => !actual)}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" />
          <path d="M9 17a3 3 0 0 0 6 0" />
        </svg>
        {sinLeer > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-700 px-1 text-[10px] font-bold text-white">
            {sinLeer}
          </span>
        )}
      </button>
      {abierta && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">Avisos</p>
            {sinLeer > 0 && (
              <button type="button" className="text-xs text-primary-800 underline" onClick={() => void marcar()}>
                Marcar leídos
              </button>
            )}
          </div>
          {avisos.length === 0 ? (
            <p className="text-sm text-slate-500">Todavía no tenés avisos.</p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {avisos.map((item) => (
                <li key={item.id} className={`rounded-lg px-2 py-2 text-sm ${item.leida ? "text-slate-500" : "bg-primary-50 text-slate-800"}`}>
                  {item.href ? (
                    <Link href={item.href} className="font-semibold" onClick={() => setAbierta(false)}>
                      {item.titulo}
                    </Link>
                  ) : (
                    <p className="font-semibold">{item.titulo}</p>
                  )}
                  <p className="mt-1">{item.cuerpo}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
