import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { desplegarBorrador } from "@/lib/fideicomisos";

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración despliega fideicomisos." }, { status: 403 });
  }
  const body = (await request.json()) as { id?: string };
  if (!body.id) return NextResponse.json({ error: "Falta el borrador." }, { status: 400 });
  try {
    const fideicomiso = await desplegarBorrador(body.id);
    return NextResponse.json({ fideicomiso });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo desplegar el fideicomiso.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
