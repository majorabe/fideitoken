import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { transferirInversor } from "@/lib/reglas";

function claro(motivo: string | null) {
  if (!motivo) return "No se pudo transferir.";
  if (motivo.includes("identidad verificada") || motivo.includes("verificad")) {
    return "Esa cuenta todavía no está verificada. Solo podés transferir a otro inversor verificado.";
  }
  if (motivo.toLowerCase().includes("compliance")) return "Esta transferencia no cumple las reglas del fideicomiso.";
  return motivo;
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "Solo un inversor puede transferir." }, { status: 403 });
  }
  const body = (await request.json()) as { fideicomisoId?: string; destino?: string; cantidad?: string };
  if (!body.fideicomisoId || !body.destino || !body.cantidad) {
    return NextResponse.json({ error: "Completá la cuenta destino y la cantidad." }, { status: 400 });
  }
  try {
    const resultado = await transferirInversor(session.user.email, body.fideicomisoId, body.destino, body.cantidad, true);
    if (!resultado.permitido) return NextResponse.json({ error: claro(resultado.motivo) }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo transferir.";
    return NextResponse.json({ error: claro(message) }, { status: 400 });
  }
}
