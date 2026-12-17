export type Perfil = "ADMIN" | "INVERSOR";

export function perfilDe(email: string): Perfil {
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.trim().toLowerCase()) ? "ADMIN" : "INVERSOR";
}
