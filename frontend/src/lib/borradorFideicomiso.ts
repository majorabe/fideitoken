import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import {
  type DatosAlta,
  type TipoActivo,
  MONEDAS,
  PAISES_ALTA,
  altaVacia,
  validarAlta,
  validarPaso,
} from "@/lib/altaFideicomiso";

const CARPETA = path.join(process.cwd(), "data", "documentos");
const MAX_PDF = 8 * 1024 * 1024;

type Fila = {
  id: string;
  nombre: string;
  simbolo: string;
  estadoAlta: string;
  tipoActivo: string;
  fiduciario: string;
  fiduciante: string;
  beneficiarios: string;
  cuit: string;
  numeroContrato: string;
  fechaInicio: string;
  fechaVencimiento: string;
  moneda: string;
  descripcion: string;
  contratoPdf: string;
  contratoNombre: string;
  prospectoPdf: string;
  prospectoNombre: string;
  nombreToken: string;
  decimales: number;
  supplyMaxima: string;
  valorNominal: string;
  montoObjetivo: string;
  maxInversores: number;
  minimoInversor: string;
  maximoInversor: string;
  paises: string;
  lockupDias: number;
  transferenciasEntreInversores: boolean;
  owner: string;
  agentes: string;
  trustedIssuer: string;
  claimKyc: boolean;
};

export function datosDeFila(fila: Fila): DatosAlta {
  const base = altaVacia();
  const tipo = fila.tipoActivo as TipoActivo | "";
  const moneda = MONEDAS.includes(fila.moneda as (typeof MONEDAS)[number])
    ? (fila.moneda as DatosAlta["moneda"])
    : base.moneda;
  const paises = fila.paises
    .split(",")
    .map((item) => Number(item))
    .filter((codigo) => PAISES_ALTA.some((item) => item.codigo === codigo));
  return {
    ...base,
    id: fila.id,
    nombre: fila.nombre,
    tipoActivo: tipo,
    fiduciario: fila.fiduciario,
    fiduciante: fila.fiduciante,
    beneficiarios: fila.beneficiarios,
    cuit: fila.cuit,
    numeroContrato: fila.numeroContrato,
    fechaInicio: fila.fechaInicio,
    fechaVencimiento: fila.fechaVencimiento,
    moneda,
    descripcion: fila.descripcion,
    contratoNombre: fila.contratoNombre,
    prospectoNombre: fila.prospectoNombre,
    nombreToken: fila.nombreToken,
    simbolo: fila.simbolo,
    decimales: fila.decimales,
    supplyMaxima: fila.supplyMaxima,
    valorNominal: fila.valorNominal,
    montoObjetivo: fila.montoObjetivo,
    maxInversores: fila.maxInversores,
    minimoInversor: fila.minimoInversor || base.minimoInversor,
    maximoInversor: fila.maximoInversor || base.maximoInversor,
    paises: paises.length > 0 ? paises : base.paises,
    lockupDias: fila.lockupDias,
    transferenciasEntreInversores: fila.transferenciasEntreInversores,
    owner: fila.owner || base.owner,
    agentes: fila.agentes ? fila.agentes.split("\n").filter(Boolean) : base.agentes,
    trustedIssuer: fila.trustedIssuer || base.trustedIssuer,
    claimKyc: fila.claimKyc,
  };
}

function aColumnas(datos: DatosAlta) {
  return {
    nombre: datos.nombre.trim(),
    simbolo: datos.simbolo.trim().toUpperCase(),
    tipoActivo: datos.tipoActivo,
    fiduciario: datos.fiduciario.trim(),
    fiduciante: datos.fiduciante.trim(),
    beneficiarios: datos.beneficiarios.trim(),
    cuit: datos.cuit.trim(),
    numeroContrato: datos.numeroContrato.trim(),
    fechaInicio: datos.fechaInicio,
    fechaVencimiento: datos.fechaVencimiento,
    moneda: datos.moneda,
    descripcion: datos.descripcion.trim(),
    nombreToken: datos.nombreToken.trim(),
    decimales: datos.decimales,
    supplyMaxima: datos.supplyMaxima.trim(),
    valorNominal: datos.valorNominal.trim(),
    montoObjetivo: datos.montoObjetivo.trim(),
    maxInversores: datos.maxInversores,
    minimoInversor: datos.minimoInversor.trim(),
    maximoInversor: datos.maximoInversor.trim(),
    paises: datos.paises.join(","),
    lockupDias: datos.lockupDias,
    transferenciasEntreInversores: datos.transferenciasEntreInversores,
    owner: datos.owner.trim(),
    agentes: datos.agentes.map((item) => item.trim()).filter(Boolean).join("\n"),
    trustedIssuer: datos.trustedIssuer.trim(),
    claimKyc: datos.claimKyc,
  };
}

async function guardarPdf(id: string, cual: "contrato" | "prospecto", archivo: File) {
  const esPdf = archivo.type === "application/pdf" || archivo.name.toLowerCase().endsWith(".pdf");
  if (!esPdf) throw new Error("Los documentos tienen que ser PDF.");
  if (archivo.size > MAX_PDF) throw new Error("Cada PDF puede pesar hasta 8 MB.");
  const carpeta = path.join(CARPETA, id);
  await mkdir(carpeta, { recursive: true });
  const destino = path.join(carpeta, `${cual}.pdf`);
  const relativo = path.relative(process.cwd(), destino);
  if (!relativo.startsWith(`data${path.sep}documentos${path.sep}`)) {
    throw new Error("No pude guardar el documento.");
  }
  await writeFile(destino, Buffer.from(await archivo.arrayBuffer()));
  return { ruta: relativo, nombre: archivo.name.replace(/[^\w.\- ()áéíóúñÁÉÍÓÚÑ]/g, "") || `${cual}.pdf` };
}

export async function leerBorrador(id: string) {
  const fila = await prisma.fideicomiso.findUnique({ where: { id } });
  if (!fila) return null;
  return fila;
}

export async function guardarBorrador(datos: DatosAlta, archivos: { contrato?: File | null; prospecto?: File | null }, exigirPaso?: number) {
  if (datos.nombre.trim().length < 2) throw new Error("Para guardar el borrador hace falta el nombre del fideicomiso.");
  const tieneContrato = Boolean(archivos.contrato) || Boolean(datos.contratoNombre);
  if (exigirPaso) {
    const error = validarPaso(exigirPaso, datos, tieneContrato);
    if (error) throw new Error(error);
  }
  if (datos.id) {
    const actual = await prisma.fideicomiso.findUnique({ where: { id: datos.id } });
    if (!actual) throw new Error("No encuentro ese borrador.");
    if (actual.estadoAlta !== "BORRADOR") throw new Error("Este fideicomiso ya está desplegado.");
  }
  const columnas = aColumnas(datos);
  const fila = datos.id
    ? await prisma.fideicomiso.update({
        where: { id: datos.id },
        data: columnas,
      })
    : await prisma.fideicomiso.create({
        data: { ...columnas, estadoAlta: "BORRADOR", identityRegistry: "" },
      });
  const extra: { contratoPdf?: string; contratoNombre?: string; prospectoPdf?: string; prospectoNombre?: string } = {};
  if (archivos.contrato && archivos.contrato.size > 0) {
    const guardado = await guardarPdf(fila.id, "contrato", archivos.contrato);
    extra.contratoPdf = guardado.ruta;
    extra.contratoNombre = guardado.nombre;
  }
  if (archivos.prospecto && archivos.prospecto.size > 0) {
    const guardado = await guardarPdf(fila.id, "prospecto", archivos.prospecto);
    extra.prospectoPdf = guardado.ruta;
    extra.prospectoNombre = guardado.nombre;
  }
  const final = Object.keys(extra).length
    ? await prisma.fideicomiso.update({ where: { id: fila.id }, data: extra })
    : fila;
  return datosDeFila(final);
}

export function errorSiNoSePuedeDesplegar(datos: DatosAlta) {
  return validarAlta(datos, Boolean(datos.contratoNombre));
}
