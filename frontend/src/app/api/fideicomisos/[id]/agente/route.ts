import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { cambiarAgente } from "@/lib/roles";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la propietaria cambia agentes." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso?.token) return NextResponse.json({ error: "Este fideicomiso todavía no tiene token." }, { status: 404 });
  const body = (await request.json()) as { wallet?: string; otorgar?: boolean };
  if (!body.wallet) return NextResponse.json({ error: "Falta la wallet." }, { status: 400 });
  try {
    const resultado = await cambiarAgente(fideicomiso.token, body.wallet, Boolean(body.otorgar));
    return NextResponse.json(resultado);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo cambiar el agente.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
