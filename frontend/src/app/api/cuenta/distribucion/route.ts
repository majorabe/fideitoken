import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { reclamarDistribucion } from "@/lib/distribuciones";

function mensaje(error: unknown) {
  const text = error instanceof Error ? error.message : "No se pudo reclamar.";
  if (text.includes("AlreadyClaimed")) return "Esa parte ya fue reclamada.";
  if (text.includes("NotVerified")) return "La wallet no está verificada en este fideicomiso.";
  if (text.includes("NothingToClaim")) return "No hay nada para reclamar.";
  return text;
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.email || session.user.perfil === "ADMIN") {
    return NextResponse.json({ error: "El reclamo lo firma la wallet del inversor." }, { status: 403 });
  }
  const body = (await request.json()) as { id?: string };
  if (!body.id) return NextResponse.json({ error: "Falta la distribución." }, { status: 400 });
  try {
    const resultado = await reclamarDistribucion(session.user.email, body.id);
    return NextResponse.json(resultado);
  } catch (error) {
    return NextResponse.json({ error: mensaje(error) }, { status: 500 });
  }
}
