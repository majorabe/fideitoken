"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { PAISES } from "@/lib/paises";
import { ORIGENES_FONDOS } from "@/lib/inversionCalculo";

export function FormularioVerificacion({
  motivo,
  inicial,
}: {
  motivo?: string | null;
  inicial?: {
    nombre: string;
    apellido: string;
    documento: string;
    fechaNacimiento: string;
    pais: string;
    domicilio: string;
    origenFondos: string;
    pep: boolean;
  } | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOcupado(true);
    setError(null);
    const response = await fetch("/api/kyc/solicitud", { method: "POST", body: new FormData(event.currentTarget) });
    const body = (await response.json()) as { error?: string };
    setOcupado(false);
    if (!response.ok) {
      setError(body.error || "No pudimos enviar la verificación.");
      return;
    }
    router.refresh();
  }

  return (
    <form className="space-y-4" onSubmit={enviar}>
      <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
      {motivo && <p className="text-sm text-red-700">Motivo del rechazo: {motivo}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Nombre
          <input className="mt-1 w-full" name="nombre" required minLength={2} defaultValue={inicial?.nombre ?? ""} />
        </label>
        <label className="block text-sm font-semibold">
          Apellido
          <input className="mt-1 w-full" name="apellido" required minLength={2} defaultValue={inicial?.apellido ?? ""} />
        </label>
        <label className="block text-sm font-semibold">
          DNI o CUIT
          <input className="mt-1 w-full" name="documento" required defaultValue={inicial?.documento ?? ""} />
        </label>
        <label className="block text-sm font-semibold">
          Fecha de nacimiento
          <input className="mt-1 w-full" type="date" name="fechaNacimiento" required defaultValue={inicial?.fechaNacimiento ?? ""} />
        </label>
      </div>
      <label className="block text-sm font-semibold">
        País
        <select className="mt-1 w-full" name="pais" required defaultValue={inicial?.pais || "Argentina"}>
          {PAISES.map((pais) => (
            <option key={pais.codigo}>{pais.nombre}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Domicilio
        <input className="mt-1 w-full" name="domicilio" required minLength={5} defaultValue={inicial?.domicilio ?? ""} />
      </label>
      <label className="block text-sm font-semibold">
        Origen de los fondos
        <select className="mt-1 w-full" name="origenFondos" required defaultValue={inicial?.origenFondos || ""}>
          <option value="">Elegir</option>
          {ORIGENES_FONDOS.map((origen) => (
            <option key={origen}>{origen}</option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="text-sm font-semibold">¿Sos una persona políticamente expuesta? <span className="text-primary-700">*</span></legend>
        <div className="mt-2 flex gap-4 text-sm">
          <label className="font-normal">
            <input type="radio" name="pep" value="no" required defaultChecked={inicial ? !inicial.pep : true} /> No
          </label>
          <label className="font-normal">
            <input type="radio" name="pep" value="si" defaultChecked={inicial?.pep === true} /> Sí
          </label>
        </div>
      </fieldset>
      <label className="block text-sm font-semibold">
        DNI frente
        <input className="mt-1 w-full" type="file" name="frente" accept="image/jpeg,image/png,application/pdf" required={!inicial} />
      </label>
      <label className="block text-sm font-semibold">
        DNI dorso
        <input className="mt-1 w-full" type="file" name="dorso" accept="image/jpeg,image/png,application/pdf" required={!inicial} />
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button className="btn-primary" type="submit" disabled={ocupado}>
        {ocupado ? "Enviando…" : inicial ? "Corregir y reenviar" : "Enviar verificación"}
      </button>
    </form>
  );
}
