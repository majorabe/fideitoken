"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const PAISES = [
  { codigo: 32, nombre: "Argentina" },
  { codigo: 858, nombre: "Uruguay" },
  { codigo: 152, nombre: "Chile" },
  { codigo: 724, nombre: "España" },
];

export function EmisionForm() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [simbolo, setSimbolo] = useState("");
  const [paises, setPaises] = useState<number[]>(PAISES.map((item) => item.codigo));
  const [saldoMaximo, setSaldoMaximo] = useState("1000");
  const [topeInversores, setTopeInversores] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  function alternar(codigo: number) {
    setPaises((actual) => (actual.includes(codigo) ? actual.filter((item) => item !== codigo) : [...actual, codigo]));
  }

  async function crear(event: React.FormEvent) {
    event.preventDefault();
    if (paises.length === 0) {
      setError("Elegí al menos un país.");
      return;
    }
    setOcupado(true);
    setError(null);
    const response = await fetch("/api/emisiones", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nombre, simbolo, paises, saldoMaximo, topeInversores: Number(topeInversores) }),
    });
    const body = (await response.json()) as { error?: string; fideicomiso?: { id: string } };
    setOcupado(false);
    if (!response.ok || !body.fideicomiso) {
      setError(body.error || "No se pudo crear la emisión.");
      return;
    }
    router.push(`/admin/fideicomisos/${body.fideicomiso.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={crear} className="card-clean space-y-4">
      <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
      <h2 className="font-poppins text-xl font-bold">Nueva emisión</h2>
      <p className="text-sm text-slate-600">
        La factory despliega la serie y reutiliza el almacenamiento de identidades de la plataforma. La cuenta dueña firma el alta.
      </p>
      <label className="block text-sm font-semibold">
        Nombre
        <input className="mt-1 w-full" value={nombre} onChange={(event) => setNombre(event.target.value)} required />
      </label>
      <label className="block text-sm font-semibold">
        Símbolo
        <input className="mt-1 w-full uppercase" value={simbolo} onChange={(event) => setSimbolo(event.target.value)} required />
      </label>
      <fieldset>
        <legend className="text-sm font-semibold">Países permitidos <span className="text-primary-700">*</span></legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {PAISES.map((item) => (
            <label key={item.codigo} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={paises.includes(item.codigo)} onChange={() => alternar(item.codigo)} />
              {item.nombre}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-semibold">
        Tope por inversor
        <input className="mt-1 w-full" value={saldoMaximo} onChange={(event) => setSaldoMaximo(event.target.value)} required />
      </label>
      <label className="block text-sm font-semibold">
        Máximo de inversores
        <input className="mt-1 w-full" value={topeInversores} onChange={(event) => setTopeInversores(event.target.value)} required />
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button type="submit" className="btn-primary" disabled={ocupado}>
        {ocupado ? "Desplegando…" : "Crear emisión"}
      </button>
    </form>
  );
}
