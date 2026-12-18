import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "No corresponde." }, { status: 403 });
  }
  await prisma.user.update({ where: { email: session.user.email }, data: { bienvenidaVista: true } });
  return NextResponse.json({ ok: true });
}
