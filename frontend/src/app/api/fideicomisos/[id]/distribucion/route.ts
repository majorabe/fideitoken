import { NextResponse } from "next/server";
import { getAddress } from "ethers";
import { auth } from "@/auth";
import { avisar } from "@/lib/avisos";
import { prisma } from "@/lib/prisma";
import { crearDistribucion, listarDistribuciones } from "@/lib/distribuciones";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración ve este reparto." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso?.token) return NextResponse.json({ error: "Este fideicomiso todavía no tiene token." }, { status: 404 });
  const distribuciones = await listarDistribuciones(fideicomiso.token);
  return NextResponse.json({ distribuciones });
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración crea distribuciones." }, { status: 403 });
  }
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: params.id } });
  if (!fideicomiso?.token) return NextResponse.json({ error: "Este fideicomiso todavía no tiene token." }, { status: 404 });
  const body = (await request.json()) as { monto?: string };
  try {
    const resultado = await crearDistribucion(fideicomiso.token, body.monto ?? "");
    const tenedores = new Set(resultado.tenedores.map((item) => item.toLowerCase()));
    const usuarios = await prisma.user.findMany({ where: { walletAddress: { not: null } } });
    for (const usuario of usuarios) {
      if (!usuario.walletAddress) continue;
      const direccion = getAddress(usuario.walletAddress).toLowerCase();
      if (!tenedores.has(direccion)) continue;
      await avisar(usuario.id, usuario.email, {
        titulo: "Tenés un cobro disponible",
        cuerpo: `Hay una renta de ${fideicomiso.nombre} lista para cobrar en tu cuenta.`,
        href: "/cuenta",
      });
    }
    return NextResponse.json(resultado);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo crear la distribución.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
