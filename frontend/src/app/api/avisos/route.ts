import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ avisos: [] });
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ avisos: [] });
  const avisos = await prisma.notificacion.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json({
    avisos: avisos.map((item) => ({
      id: item.id,
      titulo: item.titulo,
      cuerpo: item.cuerpo,
      href: item.href,
      leida: item.leida,
    })),
  });
}

export async function POST() {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "No corresponde." }, { status: 403 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ error: "No encontramos la cuenta." }, { status: 404 });
  await prisma.notificacion.updateMany({ where: { userId: user.id, leida: false }, data: { leida: true } });
  return NextResponse.json({ ok: true });
}
