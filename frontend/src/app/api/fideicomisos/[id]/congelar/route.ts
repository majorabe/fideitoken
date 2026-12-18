import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { cambiarCongelamiento } from "@/lib/controles";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración congela wallets." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso?.token) return NextResponse.json({ error: "Este fideicomiso todavía no tiene token." }, { status: 404 });
  const body = (await request.json()) as { wallet?: string; congelar?: boolean };
  if (!body.wallet) return NextResponse.json({ error: "Falta la wallet." }, { status: 400 });
  try {
    const resultado = await cambiarCongelamiento(fideicomiso.token, body.wallet, Boolean(body.congelar));
    return NextResponse.json(resultado);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo congelar la wallet.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
