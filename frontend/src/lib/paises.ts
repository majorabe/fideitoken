export const PAISES = [
  { nombre: "Argentina", codigo: 32 },
  { nombre: "Uruguay", codigo: 858 },
  { nombre: "Chile", codigo: 152 },
  { nombre: "España", codigo: 724 },
] as const;

export type EstadoKyc = "PENDIENTE" | "APROBADO" | "RECHAZADO";

export function paisPorNombre(nombre: string) {
  return PAISES.find((pais) => pais.nombre === nombre);
}
