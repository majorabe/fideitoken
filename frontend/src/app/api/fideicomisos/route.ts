import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { desplegarFideicomiso, listarFideicomisos } from "@/lib/fideicomisos";

async function exigirAdmin() {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil !== "ADMIN") return null;
  return session;
}

export async function GET() {
  if (!(await exigirAdmin())) {
    return NextResponse.json({ error: "Solo la administración ve los fideicomisos." }, { status: 403 });
  }
  const fideicomisos = await listarFideicomisos();
  return NextResponse.json({ fideicomisos });
}

export async function POST(request: Request) {
  if (!(await exigirAdmin())) {
    return NextResponse.json({ error: "Solo la administración crea fideicomisos." }, { status: 403 });
  }
  const body = (await request.json()) as { nombre?: string; simbolo?: string };
  const nombre = body.nombre?.trim() ?? "";
  const simbolo = body.simbolo?.trim().toUpperCase() ?? "";
  if (nombre.length < 2 || nombre.length > 64) {
    return NextResponse.json({ error: "El nombre tiene que tener entre 2 y 64 caracteres." }, { status: 400 });
  }
  if (!/^[A-Z0-9]{2,8}$/.test(simbolo)) {
    return NextResponse.json({ error: "El símbolo usa de 2 a 8 letras o números." }, { status: 400 });
  }
  try {
    const fideicomiso = await desplegarFideicomiso(nombre, simbolo);
    return NextResponse.json({ fideicomiso });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo desplegar el fideicomiso.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
