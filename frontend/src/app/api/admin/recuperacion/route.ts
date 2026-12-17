import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { buscarInversor, recuperarWallet } from "@/lib/controles";

async function exigirAdmin() {
  const session = await auth();
  return session?.user?.perfil === "ADMIN";
}

export async function GET(request: Request) {
  if (!(await exigirAdmin())) {
    return NextResponse.json({ error: "Solo la administración recupera wallets." }, { status: 403 });
  }
  const email = new URL(request.url).searchParams.get("email")?.trim().toLowerCase() ?? "";
  if (!email.includes("@")) return NextResponse.json({ error: "Escribí el email del inversor." }, { status: 400 });
  const inversor = await buscarInversor(email);
  if (!inversor) return NextResponse.json({ error: "No hay un inversor con ese email y wallet." }, { status: 404 });
  return NextResponse.json({ inversor });
}

export async function POST(request: Request) {
  if (!(await exigirAdmin())) {
    return NextResponse.json({ error: "Solo la administración recupera wallets." }, { status: 403 });
  }
  const body = (await request.json()) as { email?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  try {
    const resultado = await recuperarWallet(email);
    return NextResponse.json(resultado);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo recuperar la wallet.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
