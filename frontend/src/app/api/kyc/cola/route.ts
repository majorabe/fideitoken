import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { avisar } from "@/lib/avisos";
import { prepararSello } from "@/lib/kycOnchain";

async function exigirAdmin() {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil !== "ADMIN") return null;
  return session;
}

export async function GET() {
  if (!(await exigirAdmin())) {
    return NextResponse.json({ error: "Solo la administración ve esta cola." }, { status: 403 });
  }
  const solicitudes = await prisma.kycSolicitud.findMany({
    orderBy: { updatedAt: "desc" },
    include: { user: { select: { email: true, walletAddress: true } } },
  });
  return NextResponse.json({
    solicitudes: solicitudes.map((item) => ({
      id: item.id,
      nombre: item.nombre,
      documento: item.documento,
      pais: item.pais,
      paisCodigo: item.paisCodigo,
      origenFondos: item.origenFondos,
      archivoNombre: item.archivoNombre,
      estado: item.estado,
      motivo: item.motivo,
      identityAddress: item.identityAddress,
      identityTx: item.identityTx,
      confirmTx: item.confirmTx,
      habilitado: item.habilitado,
      email: item.user.email,
      walletAddress: item.user.walletAddress,
    })),
  });
}

export async function POST(request: Request) {
  if (!(await exigirAdmin())) {
    return NextResponse.json({ error: "Solo la administración resuelve una verificación." }, { status: 403 });
  }
  const body = (await request.json()) as { id?: string; estado?: string; motivo?: string };
  if (!body.id || (body.estado !== "APROBADO" && body.estado !== "RECHAZADO")) {
    return NextResponse.json({ error: "Indicá si se aprueba o se rechaza." }, { status: 400 });
  }
  const motivo = typeof body.motivo === "string" ? body.motivo.trim().slice(0, 240) : "";
  if (body.estado === "RECHAZADO" && !motivo) {
    return NextResponse.json({ error: "El rechazo necesita un motivo." }, { status: 400 });
  }

  const actual = await prisma.kycSolicitud.findUnique({
    where: { id: body.id },
    include: { user: true },
  });
  if (!actual) return NextResponse.json({ error: "No está la solicitud." }, { status: 404 });

  let identityAddress = actual.identityAddress;
  let identityTx = actual.identityTx;
  if (body.estado === "APROBADO") {
    if (!actual.user.walletAddress) {
      return NextResponse.json({ error: "El inversor todavía no tiene wallet de prueba." }, { status: 400 });
    }
    try {
      const sello = await prepararSello(actual.user.walletAddress, actual.paisCodigo);
      identityAddress = sello.identity;
      identityTx = sello.identityTx ?? sello.registerTx ?? identityTx;
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo crear la identidad.";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  const solicitud = await prisma.kycSolicitud.update({
    where: { id: body.id },
    data: {
      estado: body.estado,
      motivo: body.estado === "RECHAZADO" ? motivo : null,
      identityAddress,
      identityTx,
    },
  });
  await avisar(actual.userId, actual.user.email, body.estado === "APROBADO"
    ? {
        titulo: "Aprobamos tu verificación",
        cuerpo: "Tu identidad fue aprobada. Entrá a tu cuenta y tocá Activar mi cuenta para poder invertir.",
        href: "/cuenta",
      }
    : {
        titulo: "No pudimos aprobar tu verificación",
        cuerpo: `Revisá este motivo y volvé a enviarla: ${motivo}`,
        href: "/cuenta",
      });
  return NextResponse.json({ solicitud });
}
