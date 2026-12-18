import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { activarReglas } from "@/lib/reglas";

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración activa las reglas." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso?.token) return NextResponse.json({ error: "Este fideicomiso todavía no tiene token." }, { status: 404 });
  try {
    const reglas = await activarReglas(fideicomiso.token);
    return NextResponse.json({ reglas });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudieron activar las reglas.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
