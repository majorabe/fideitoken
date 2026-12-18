export const ORIGENES_FONDOS = ["Salario", "Ahorros", "Venta de bienes", "Herencia", "Actividad comercial", "Otro"] as const;

export const PAGO_PRUEBA = {
  alias: "fidei.cobros",
  cbu: "0170099220000012345678",
  titular: "FideiToken Fiduciaria",
};

export function aEntero(valor: string, decimales: number): bigint | null {
  const limpio = valor.trim();
  if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
  const [entero, frac = ""] = limpio.split(".");
  if (frac.length > decimales) return null;
  const escala = 10n ** BigInt(decimales);
  return BigInt(entero || "0") * escala + BigInt((frac.padEnd(decimales, "0") || "0"));
}

function textoDeUnidades(unidades: bigint, decimales: number) {
  if (decimales === 0) return unidades.toString();
  const escala = 10n ** BigInt(decimales);
  const entero = unidades / escala;
  const frac = (unidades % escala).toString().padStart(decimales, "0").replace(/0+$/, "");
  return frac ? `${entero.toString()}.${frac}` : entero.toString();
}

export function calcularTokens(monto: string, nominal: string, decimales: number) {
  const dinero = aEntero(monto, 2);
  const precio = aEntero(nominal, 2);
  if (dinero === null || precio === null || precio === 0n || dinero === 0n) return null;
  if (!Number.isInteger(decimales) || decimales < 0 || decimales > 18) return null;
  const producto = dinero * 10n ** BigInt(decimales);
  if (producto % precio !== 0n) return null;
  const unidades = producto / precio;
  return { texto: textoDeUnidades(unidades, decimales), unidades };
}

export function valorEnMoneda(unidades: bigint, decimales: number, nominal: string) {
  const precio = aEntero(nominal, 2);
  if (precio === null) return null;
  const centavos = (unidades * precio) / 10n ** BigInt(decimales);
  const entero = centavos / 100n;
  const frac = (centavos % 100n).toString().padStart(2, "0");
  const grouped = entero.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${grouped},${frac}`;
}
