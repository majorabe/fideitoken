"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function NuevoFideicomiso() {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [simbolo, setSimbolo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function desplegar(event: React.FormEvent) {
    event.preventDefault();
    setOcupado(true);
    setError(null);
    const response = await fetch("/api/fideicomisos", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nombre, simbolo }),
    });
    const body = (await response.json()) as { error?: string; fideicomiso?: { id: string } };
    setOcupado(false);
    if (!response.ok || !body.fideicomiso) {
      setError(body.error || "No se pudo desplegar el fideicomiso.");
      return;
    }
    setAbierto(false);
    setNombre("");
    setSimbolo("");
    router.push(`/admin/fideicomisos/${body.fideicomiso.id}`);
    router.refresh();
  }

  if (!abierto) {
    return (
      <button type="button" className="btn-primary" onClick={() => setAbierto(true)}>
        Nuevo fideicomiso
      </button>
    );
  }

  return (
    <form onSubmit={desplegar} className="card-clean space-y-4">
      <div>
        <h2 className="font-poppins text-xl font-bold">Nuevo fideicomiso</h2>
        <p className="mt-1 text-sm text-slate-600">
          Se despliega una suite nueva con la TREX Factory que ya está en Anvil.
        </p>
      </div>
      <label className="block text-sm font-semibold">
        Nombre
        <input
          className="mt-1 w-full"
          value={nombre}
          onChange={(event) => setNombre(event.target.value)}
          required
          minLength={2}
          maxLength={64}
        />
      </label>
      <label className="block text-sm font-semibold">
        Símbolo
        <input
          className="mt-1 w-full uppercase"
          value={simbolo}
          onChange={(event) => setSimbolo(event.target.value.toUpperCase())}
          required
          minLength={2}
          maxLength={8}
          pattern="[A-Za-z0-9]{2,8}"
        />
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={ocupado}>
          {ocupado ? "Desplegando…" : "Desplegar"}
        </button>
        <button type="button" className="btn-secondary" onClick={() => setAbierto(false)} disabled={ocupado}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
