import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { confirmarPago } from "@/lib/suscripciones";

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración confirma pagos." }, { status: 403 });
  }
  const body = (await request.json()) as { id?: string };
  if (!body.id) return NextResponse.json({ error: "Falta la suscripción." }, { status: 400 });
  try {
    const suscripcion = await confirmarPago(body.id);
    return NextResponse.json({ suscripcion });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo confirmar el pago.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
