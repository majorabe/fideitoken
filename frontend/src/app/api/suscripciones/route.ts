import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { crearSuscripcion } from "@/lib/suscripciones";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "Solo un inversor puede invertir." }, { status: 403 });
  }
  const body = (await request.json()) as { fideicomisoId?: string; monto?: string; acepta?: boolean };
  if (!body.fideicomisoId || !body.monto) {
    return NextResponse.json({ error: "Indicá el fideicomiso y el monto." }, { status: 400 });
  }
  try {
    const suscripcion = await crearSuscripcion(session.user.email, body.fideicomisoId, body.monto, Boolean(body.acepta));
    return NextResponse.json({ suscripcion });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No pudimos registrar la inversión.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
