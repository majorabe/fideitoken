export const PASOS_INVERSOR = [
  "Registrate",
  "Verificá tu identidad",
  "Aprobación",
  "Activá tu cuenta",
  "Hacé tu primera inversión",
] as const;

export function situacionInversor(
  kyc: { estado: string; habilitado: boolean } | null,
  invirtio: boolean
) {
  const rechazada = kyc?.estado === "RECHAZADO";
  let paso = 2;
  if (kyc && kyc.estado === "PENDIENTE") paso = 3;
  else if (kyc && kyc.estado === "APROBADO" && !kyc.habilitado) paso = 4;
  else if (kyc?.habilitado && !invirtio) paso = 5;
  else if (kyc?.habilitado && invirtio) paso = 6;
  else if (rechazada) paso = 2;
  return { paso, rechazada, completa: paso === 6 };
}

export function cuandoDisponible(indice: number) {
  if (indice === 3) return "Disponible cuando envíes tu verificación.";
  if (indice === 4) return "Disponible cuando aprobemos tu identidad.";
  if (indice === 5) return "Disponible cuando actives tu cuenta.";
  return "Disponible cuando completes el paso anterior.";
}
