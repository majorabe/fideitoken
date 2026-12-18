export const CUENTA_PROPIETARIA = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
export const CUENTA_AGENTE = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
export const CUENTA_EMISOR = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";

export const TIPOS_ACTIVO = [
  { id: "inmobiliario", nombre: "Inmobiliario" },
  { id: "agro", nombre: "Agro" },
  { id: "energia", nombre: "Energía" },
  { id: "otro", nombre: "Otro" },
] as const;

export const MONEDAS = ["USD", "ARS", "EUR"] as const;

export const PAISES_ALTA = [
  { codigo: 32, nombre: "Argentina" },
  { codigo: 858, nombre: "Uruguay" },
  { codigo: 152, nombre: "Chile" },
  { codigo: 724, nombre: "España" },
] as const;

export type TipoActivo = (typeof TIPOS_ACTIVO)[number]["id"];

export type DatosAlta = {
  id?: string;
  nombre: string;
  tipoActivo: TipoActivo | "";
  fiduciario: string;
  fiduciante: string;
  beneficiarios: string;
  cuit: string;
  numeroContrato: string;
  fechaInicio: string;
  fechaVencimiento: string;
  moneda: (typeof MONEDAS)[number] | "";
  descripcion: string;
  contratoNombre: string;
  prospectoNombre: string;
  nombreToken: string;
  simbolo: string;
  decimales: number;
  supplyMaxima: string;
  valorNominal: string;
  montoObjetivo: string;
  maxInversores: number;
  minimoInversor: string;
  maximoInversor: string;
  paises: number[];
  lockupDias: number;
  transferenciasEntreInversores: boolean;
  owner: string;
  agentes: string[];
  trustedIssuer: string;
  claimKyc: boolean;
};

export function altaVacia(): DatosAlta {
  return {
    nombre: "",
    tipoActivo: "",
    fiduciario: "",
    fiduciante: "",
    beneficiarios: "",
    cuit: "",
    numeroContrato: "",
    fechaInicio: "",
    fechaVencimiento: "",
    moneda: "USD",
    descripcion: "",
    contratoNombre: "",
    prospectoNombre: "",
    nombreToken: "",
    simbolo: "",
    decimales: 18,
    supplyMaxima: "",
    valorNominal: "",
    montoObjetivo: "",
    maxInversores: 50,
    minimoInversor: "1",
    maximoInversor: "1000",
    paises: PAISES_ALTA.map((item) => item.codigo),
    lockupDias: 0,
    transferenciasEntreInversores: true,
    owner: CUENTA_PROPIETARIA,
    agentes: [CUENTA_AGENTE],
    trustedIssuer: CUENTA_EMISOR,
    claimKyc: true,
  };
}

export function nombreTipo(id: string) {
  return TIPOS_ACTIVO.find((item) => item.id === id)?.nombre ?? id;
}

export function nombrePais(codigo: number) {
  return PAISES_ALTA.find((item) => item.codigo === codigo)?.nombre ?? String(codigo);
}

function cantidadValida(valor: string, decimales: number) {
  const limpio = valor.trim();
  if (!/^\d+(\.\d+)?$/.test(limpio)) return false;
  const [entero, frac = ""] = limpio.split(".");
  if (frac.length > decimales) return false;
  return /[1-9]/.test(`${entero}${frac}`);
}

function compararCantidades(a: string, b: string) {
  const [ae, af = ""] = a.trim().split(".");
  const [be, bf = ""] = b.trim().split(".");
  const escala = Math.max(af.length, bf.length);
  const factor = 10n ** BigInt(escala);
  const av = BigInt(ae || "0") * factor + BigInt((af.padEnd(escala, "0") || "0"));
  const bv = BigInt(be || "0") * factor + BigInt((bf.padEnd(escala, "0") || "0"));
  return av < bv ? -1 : av > bv ? 1 : 0;
}

function direccionValida(valor: string) {
  return /^0x[a-fA-F0-9]{40}$/.test(valor.trim());
}

export function validarPaso(paso: number, datos: DatosAlta, tieneContrato: boolean): string | null {
  if (paso === 1) {
    if (datos.nombre.trim().length < 2 || datos.nombre.trim().length > 80) {
      return "El nombre tiene que tener entre 2 y 80 caracteres.";
    }
    if (!TIPOS_ACTIVO.some((item) => item.id === datos.tipoActivo)) return "Elegí el tipo de activo.";
    if (datos.fiduciario.trim().length < 2) return "Indicá el fiduciario.";
    if (datos.fiduciante.trim().length < 2) return "Indicá el fiduciante.";
    if (datos.beneficiarios.trim().length < 2) return "Indicá los beneficiarios.";
    if (!/^\d{2}-?\d{8}-?\d$/.test(datos.cuit.trim())) return "El CUIT tiene 11 dígitos, con o sin guiones.";
    if (datos.numeroContrato.trim().length < 1) return "Indicá el número de contrato.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fechaInicio) || Number.isNaN(Date.parse(datos.fechaInicio))) {
      return "La fecha de inicio no es válida.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fechaVencimiento) || Number.isNaN(Date.parse(datos.fechaVencimiento))) {
      return "La fecha de vencimiento no es válida.";
    }
    if (datos.fechaVencimiento <= datos.fechaInicio) return "El vencimiento tiene que ser posterior al inicio.";
    if (!MONEDAS.includes(datos.moneda as (typeof MONEDAS)[number])) return "Elegí la moneda de referencia.";
    if (datos.descripcion.trim().length < 10) return "La descripción tiene que explicar el fideicomiso.";
    if (!tieneContrato && !datos.contratoNombre) return "Adjuntá el contrato en PDF.";
    return null;
  }
  if (paso === 2) {
    if (datos.nombreToken.trim().length < 2 || datos.nombreToken.trim().length > 64) {
      return "El nombre del token tiene que tener entre 2 y 64 caracteres.";
    }
    if (!/^[A-Za-z0-9]{2,8}$/.test(datos.simbolo.trim())) return "El símbolo usa de 2 a 8 letras o números.";
    if (!Number.isInteger(datos.decimales) || datos.decimales < 0 || datos.decimales > 18) {
      return "Los decimales van de 0 a 18.";
    }
    if (!cantidadValida(datos.supplyMaxima, datos.decimales)) return "La supply máxima tiene que ser mayor a cero.";
    if (!cantidadValida(datos.valorNominal, 2)) return "El valor nominal tiene que ser mayor a cero.";
    if (!cantidadValida(datos.montoObjetivo, 2)) return "El monto objetivo tiene que ser mayor a cero.";
    if (compararCantidades(datos.montoObjetivo, datos.valorNominal) < 0) {
      return "El monto objetivo no puede ser menor que el valor nominal de un token.";
    }
    return null;
  }
  if (paso === 3) {
    if (!Number.isInteger(datos.maxInversores) || datos.maxInversores < 1 || datos.maxInversores > 300) {
      return "El máximo de inversores va de 1 a 300.";
    }
    if (!cantidadValida(datos.minimoInversor, datos.decimales)) return "El mínimo por inversor tiene que ser mayor a cero.";
    if (!cantidadValida(datos.maximoInversor, datos.decimales)) return "El máximo por inversor tiene que ser mayor a cero.";
    if (compararCantidades(datos.minimoInversor, datos.maximoInversor) > 0) {
      return "El mínimo por inversor no puede superar el máximo.";
    }
    if (compararCantidades(datos.maximoInversor, datos.supplyMaxima) > 0) {
      return "El máximo por inversor no puede superar la supply máxima.";
    }
    const paises = datos.paises.filter((codigo) => PAISES_ALTA.some((item) => item.codigo === codigo));
    if (paises.length === 0) return "Elegí al menos un país.";
    if (!Number.isInteger(datos.lockupDias) || datos.lockupDias < 0 || datos.lockupDias > 3650) {
      return "El lock-up va de 0 a 3650 días.";
    }
    return null;
  }
  if (paso === 4) {
    if (!direccionValida(datos.owner)) return "El owner tiene que ser una dirección de 20 bytes.";
    const agentes = datos.agentes.map((item) => item.trim()).filter(Boolean);
    if (agentes.length === 0) return "Indicá al menos un agente.";
    if (agentes.some((item) => !direccionValida(item))) return "Hay un agente que no es una dirección válida.";
    if (!direccionValida(datos.trustedIssuer)) return "El Trusted Issuer tiene que ser una dirección válida.";
    if (!datos.claimKyc) return "El alta exige el claim de KYC.";
    return null;
  }
  return null;
}

export function validarAlta(datos: DatosAlta, tieneContrato: boolean) {
  for (const paso of [1, 2, 3, 4]) {
    const error = validarPaso(paso, datos, tieneContrato);
    if (error) return error;
  }
  return null;
}
