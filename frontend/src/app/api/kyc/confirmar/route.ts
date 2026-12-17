import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { decryptPrivateKey } from "@/lib/devWallet";
import { confirmarSello } from "@/lib/kycOnchain";

export async function POST() {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "Solo el inversor confirma su sello." }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { kyc: true },
  });
  if (!user?.kyc || user.kyc.estado !== "APROBADO" || !user.kyc.identityAddress) {
    return NextResponse.json({ error: "La administración todavía no registró la identidad." }, { status: 400 });
  }
  if (!user.walletKeyEnc) {
    return NextResponse.json({ error: "Esta cuenta no tiene wallet de prueba." }, { status: 400 });
  }

  try {
    const result = await confirmarSello(decryptPrivateKey(user.walletKeyEnc), user.kyc.identityAddress);
    const solicitud = await prisma.kycSolicitud.update({
      where: { id: user.kyc.id },
      data: { confirmTx: result.hash ?? user.kyc.confirmTx, habilitado: result.verified },
    });
    if (!result.verified) {
      return NextResponse.json(
        { error: "El claim se envió, pero el registro todavía no marca la cartera como verificada.", solicitud },
        { status: 500 }
      );
    }
    return NextResponse.json({ solicitud });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo confirmar el sello.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
