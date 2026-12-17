import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { paisPorNombre } from "@/lib/paises";

function limpio(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "No corresponde." }, { status: 403 });
  }
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { kyc: true },
  });
  return NextResponse.json({ solicitud: user?.kyc ?? null });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "Solo un inversor puede enviar la verificación." }, { status: 403 });
  }

  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ error: "No encontramos la cuenta." }, { status: 404 });

  const body = (await request.json()) as Record<string, unknown>;
  const nombre = limpio(body.nombre, 120);
  const documento = limpio(body.documento, 40);
  const pais = limpio(body.pais, 40);
  const origenFondos = limpio(body.origenFondos, 240);
  const archivoNombre = limpio(body.archivoNombre, 180);
  const elegido = paisPorNombre(pais);

  if (!nombre || !documento || !origenFondos || !elegido) {
    return NextResponse.json({ error: "Completá nombre, documento, país y origen de los fondos." }, { status: 400 });
  }

  const actual = await prisma.kycSolicitud.findUnique({ where: { userId: user.id } });
  if (actual?.estado === "APROBADO") {
    return NextResponse.json({ error: "Esta verificación ya está aprobada." }, { status: 409 });
  }

  const data = {
    nombre,
    documento,
    pais: elegido.nombre,
    paisCodigo: elegido.codigo,
    origenFondos,
    archivoNombre: archivoNombre || null,
    estado: "PENDIENTE",
    motivo: null,
  };
  const solicitud = actual
    ? await prisma.kycSolicitud.update({ where: { userId: user.id }, data })
    : await prisma.kycSolicitud.create({ data: { ...data, userId: user.id } });

  return NextResponse.json({ solicitud });
}
