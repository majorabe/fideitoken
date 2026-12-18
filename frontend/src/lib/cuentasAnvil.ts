export const CUENTA_PROPIETARIA = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
export const CUENTA_AGENTE = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
export const CUENTA_EMISOR = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";

export function etiquetaCuentaAnvil(address: string | null | undefined): string | null {
  const actual = address?.toLowerCase();
  if (!actual) return null;
  if (actual === CUENTA_PROPIETARIA.toLowerCase()) return "Cuenta 0 · propietaria";
  if (actual === CUENTA_AGENTE.toLowerCase()) return "Cuenta 1 · agente";
  if (actual === CUENTA_EMISOR.toLowerCase()) return "Cuenta 2 · emisor de KYC";
  return null;
}
