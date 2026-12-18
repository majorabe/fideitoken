import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la administración abre estos documentos." }, { status: 403 });
  }
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const cual = url.searchParams.get("cual");
  if (!id || (cual !== "contrato" && cual !== "prospecto")) {
    return NextResponse.json({ error: "Documento desconocido." }, { status: 400 });
  }
  const fila = await prisma.fideicomiso.findUnique({ where: { id } });
  if (!fila) return NextResponse.json({ error: "No encuentro ese fideicomiso." }, { status: 404 });
  const relativo = cual === "contrato" ? fila.contratoPdf : fila.prospectoPdf;
  const nombre = cual === "contrato" ? fila.contratoNombre : fila.prospectoNombre;
  const base = path.join(process.cwd(), "data", "documentos");
  const absoluto = path.resolve(process.cwd(), relativo);
  if (!relativo || !absoluto.startsWith(base)) {
    return NextResponse.json({ error: "Ese fideicomiso no tiene ese PDF." }, { status: 404 });
  }
  const bytes = await readFile(absoluto);
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${nombre || `${cual}.pdf`}"`,
    },
  });
}
