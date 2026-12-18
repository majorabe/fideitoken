import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { cambiarPausa } from "@/lib/controles";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración pausa el token." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso?.token) return NextResponse.json({ error: "Este fideicomiso todavía no tiene token." }, { status: 404 });
  const body = (await request.json()) as { pausar?: boolean };
  try {
    const resultado = await cambiarPausa(fideicomiso.token, Boolean(body.pausar));
    return NextResponse.json(resultado);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo cambiar la pausa.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
