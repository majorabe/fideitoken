import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { mintear } from "@/lib/reglas";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración mintea." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso?.token) return NextResponse.json({ error: "Este fideicomiso todavía no tiene token." }, { status: 404 });
  const body = (await request.json()) as { wallet?: string; cantidad?: string };
  try {
    const resultado = await mintear(fideicomiso.token, body.wallet ?? "", body.cantidad ?? "");
    return NextResponse.json(resultado);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo mintear.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
