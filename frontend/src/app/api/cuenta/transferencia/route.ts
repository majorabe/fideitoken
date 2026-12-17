import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { transferirInversor } from "@/lib/reglas";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "La transferencia la firma la wallet del inversor." }, { status: 403 });
  }
  const body = (await request.json()) as {
    fideicomisoId?: string;
    destino?: string;
    cantidad?: string;
    enviar?: boolean;
  };
  try {
    const resultado = await transferirInversor(
      session.user.email,
      body.fideicomisoId ?? "",
      body.destino ?? "",
      body.cantidad ?? "",
      Boolean(body.enviar)
    );
    return NextResponse.json(resultado);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo revisar la transferencia.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
