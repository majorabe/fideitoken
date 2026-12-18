import { Contract, JsonRpcProvider } from "ethers";
import { nombreTipo } from "@/lib/altaFideicomiso";
import { aEntero } from "@/lib/inversionCalculo";
import { prisma } from "@/lib/prisma";
import { formatCantidadIngresada, formatTokenAmount } from "@/utils/formatting";

export type FichaPublica = {
  id: string;
  nombre: string;
  simbolo: string;
  tipo: string;
  rentabilidad: string;
  plazo: string;
  valorToken: string;
  minimo: string;
  moneda: string;
  cupo: number | null;
  cupoTexto: string;
  descripcion: string;
  fiduciario: string;
  fiduciante: string;
  contratoNombre: string;
  prospectoNombre: string;
  fechaInicio: string;
  fechaVencimiento: string;
  lockupDias: number;
  valorNominal: string;
  decimales: number;
  minimoInversor: string;
};

function plazoDe(fin: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fin)) return "Sin fecha de cierre";
  const fecha = new Date(`${fin}T00:00:00`);
  if (Number.isNaN(fecha.getTime())) return "Sin fecha de cierre";
  return `Hasta el ${fecha.toLocaleDateString("es-AR")}`;
}

function provider() {
  const rpc = (process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545").replace("localhost", "127.0.0.1");
  return new JsonRpcProvider(rpc, 31337, { staticNetwork: true, cacheTimeout: -1 });
}

export async function listarCatalogo(): Promise<FichaPublica[]> {
  const filas = await prisma.fideicomiso.findMany({
    where: { estadoAlta: "DESPLEGADO", NOT: { token: null } },
    orderBy: { createdAt: "asc" },
  });
  const red = provider();
  return Promise.all(filas.map((fila) => fichaDe(fila, red)));
}

export async function obtenerDelCatalogo(id: string) {
  const fila = await prisma.fideicomiso.findUnique({ where: { id } });
  if (!fila?.token || fila.estadoAlta !== "DESPLEGADO") return null;
  return fichaDe(fila, provider());
}

async function fichaDe(
  fila: {
    id: string;
    nombre: string;
    simbolo: string;
    tipoActivo: string;
    rentabilidad: string;
    fechaVencimiento: string;
    valorNominal: string;
    minimoInversor: string;
    moneda: string;
    supplyMaxima: string;
    descripcion: string;
    fiduciario: string;
    fiduciante: string;
    contratoNombre: string;
    prospectoNombre: string;
    fechaInicio: string;
    lockupDias: number;
    decimales: number;
    token: string | null;
  },
  red: JsonRpcProvider
): Promise<FichaPublica> {
  let supply = 0n;
  let decimales = fila.decimales;
  if (fila.token) {
    try {
      const token = new Contract(fila.token, ["function totalSupply() view returns (uint256)", "function decimals() view returns (uint8)"], red);
      supply = (await token.totalSupply()) as bigint;
      decimales = Number(await token.decimals());
    } catch {
      supply = 0n;
    }
  }
  const tope = fila.supplyMaxima ? aEntero(fila.supplyMaxima, decimales) : null;
  const cupo = tope && tope > 0n ? Math.min(100, Number((supply * 10000n) / tope) / 100) : null;
  return {
    id: fila.id,
    nombre: fila.nombre,
    simbolo: fila.simbolo,
    tipo: fila.tipoActivo ? nombreTipo(fila.tipoActivo) : "Sin clasificar",
    rentabilidad: fila.rentabilidad || "A confirmar",
    plazo: plazoDe(fila.fechaVencimiento),
    valorToken: fila.valorNominal ? `${formatCantidadIngresada(fila.valorNominal)} ${fila.moneda || ""}`.trim() : "A confirmar",
    minimo: fila.minimoInversor ? `${formatCantidadIngresada(fila.minimoInversor)} tokens` : "Sin mínimo",
    moneda: fila.moneda,
    cupo,
    cupoTexto: tope && tope > 0n ? `${formatTokenAmount(supply, decimales)} de ${formatCantidadIngresada(fila.supplyMaxima)}` : "Sin cupo definido",
    descripcion: fila.descripcion,
    fiduciario: fila.fiduciario,
    fiduciante: fila.fiduciante,
    contratoNombre: fila.contratoNombre,
    prospectoNombre: fila.prospectoNombre,
    fechaInicio: fila.fechaInicio,
    fechaVencimiento: fila.fechaVencimiento,
    lockupDias: fila.lockupDias,
    valorNominal: fila.valorNominal,
    decimales,
    minimoInversor: fila.minimoInversor,
  };
}
