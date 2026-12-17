import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { crearDistribucion, listarDistribuciones } from "@/lib/distribuciones";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración ve este reparto." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso) return NextResponse.json({ error: "No encuentro ese fideicomiso." }, { status: 404 });
  const distribuciones = await listarDistribuciones(fideicomiso.token);
  return NextResponse.json({ distribuciones });
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración crea distribuciones." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso) return NextResponse.json({ error: "No encuentro ese fideicomiso." }, { status: 404 });
  const body = (await request.json()) as { monto?: string };
  try {
    const resultado = await crearDistribucion(fideicomiso.token, body.monto ?? "");
    return NextResponse.json(resultado);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo crear la distribución.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
