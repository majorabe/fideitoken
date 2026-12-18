import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { MONEDAS, TIPOS_ACTIVO, altaVacia, type DatosAlta, type TipoActivo } from "@/lib/altaFideicomiso";
import { guardarBorrador } from "@/lib/borradorFideicomiso";

async function esAdmin() {
  const session = await auth();
  return session?.user?.perfil === "ADMIN";
}

function texto(value: unknown) {
  return typeof value === "string" ? value : "";
}

function datosDe(raw: unknown): DatosAlta {
  const body = (raw ?? {}) as Partial<DatosAlta>;
  const base = altaVacia();
  const tipo = TIPOS_ACTIVO.some((item) => item.id === body.tipoActivo) ? (body.tipoActivo as TipoActivo) : "";
  const moneda = MONEDAS.includes(body.moneda as (typeof MONEDAS)[number]) ? body.moneda : base.moneda;
  return {
    ...base,
    id: typeof body.id === "string" && body.id ? body.id : undefined,
    nombre: texto(body.nombre),
    tipoActivo: tipo,
    fiduciario: texto(body.fiduciario),
    fiduciante: texto(body.fiduciante),
    beneficiarios: texto(body.beneficiarios),
    cuit: texto(body.cuit),
    numeroContrato: texto(body.numeroContrato),
    fechaInicio: texto(body.fechaInicio),
    fechaVencimiento: texto(body.fechaVencimiento),
    moneda: moneda ?? "",
    descripcion: texto(body.descripcion),
    contratoNombre: texto(body.contratoNombre),
    prospectoNombre: texto(body.prospectoNombre),
    nombreToken: texto(body.nombreToken),
    simbolo: texto(body.simbolo),
    decimales: Number.isInteger(body.decimales) ? Number(body.decimales) : base.decimales,
    supplyMaxima: texto(body.supplyMaxima),
    valorNominal: texto(body.valorNominal),
    montoObjetivo: texto(body.montoObjetivo),
    maxInversores: Number.isInteger(body.maxInversores) ? Number(body.maxInversores) : base.maxInversores,
    minimoInversor: texto(body.minimoInversor) || base.minimoInversor,
    maximoInversor: texto(body.maximoInversor) || base.maximoInversor,
    paises: Array.isArray(body.paises) ? body.paises.map(Number).filter((item) => Number.isInteger(item)) : base.paises,
    lockupDias: Number.isInteger(body.lockupDias) ? Number(body.lockupDias) : 0,
    transferenciasEntreInversores: body.transferenciasEntreInversores !== false,
    owner: texto(body.owner) || base.owner,
    agentes: Array.isArray(body.agentes) ? body.agentes.map((item) => String(item)) : base.agentes,
    trustedIssuer: texto(body.trustedIssuer) || base.trustedIssuer,
    claimKyc: body.claimKyc !== false,
  };
}

function archivoDe(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return null;
  return value;
}

export async function POST(request: Request) {
  if (!(await esAdmin())) {
    return NextResponse.json({ error: "Solo la administración guarda borradores." }, { status: 403 });
  }
  const form = await request.formData();
  let datos: DatosAlta;
  try {
    datos = datosDe(JSON.parse(String(form.get("datos") ?? "{}")));
  } catch {
    return NextResponse.json({ error: "El formulario llegó incompleto." }, { status: 400 });
  }
  const paso = Number(form.get("paso") ?? "");
  try {
    const guardado = await guardarBorrador(
      datos,
      { contrato: archivoDe(form.get("contrato")), prospecto: archivoDe(form.get("prospecto")) },
      Number.isInteger(paso) && paso >= 1 && paso <= 4 ? paso : undefined
    );
    return NextResponse.json({ datos: guardado });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo guardar el borrador.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
