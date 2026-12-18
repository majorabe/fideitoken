import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { decryptPrivateKey } from "@/lib/devWallet";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "No corresponde." }, { status: 403 });
  }
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user?.walletKeyEnc) return NextResponse.json({ error: "Esta cuenta todavía no tiene wallet." }, { status: 400 });
  return NextResponse.json({ clave: decryptPrivateKey(user.walletKeyEnc) });
}
