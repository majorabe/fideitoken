import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { desplegarFideicomiso } from "@/lib/fideicomisos";

const PAISES = [32, 858, 152, 724];

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user?.perfil !== "ADMIN") {
    return NextResponse.json({ error: "Solo la propietaria crea emisiones." }, { status: 403 });
  }
  const body = (await request.json()) as {
    nombre?: string;
    simbolo?: string;
    paises?: number[];
    saldoMaximo?: string;
    topeInversores?: number;
  };
  const nombre = body.nombre?.trim() ?? "";
  const simbolo = body.simbolo?.trim().toUpperCase() ?? "";
  const paises = (body.paises ?? []).map(Number).filter((codigo) => PAISES.includes(codigo));
  const saldoMaximo = body.saldoMaximo?.trim() || "1000";
  const topeInversores = Number(body.topeInversores || 50);
  if (nombre.length < 2 || nombre.length > 64) {
    return NextResponse.json({ error: "El nombre tiene que tener entre 2 y 64 caracteres." }, { status: 400 });
  }
  if (!/^[A-Z0-9]{2,8}$/.test(simbolo)) {
    return NextResponse.json({ error: "El símbolo usa de 2 a 8 letras o números." }, { status: 400 });
  }
  if (paises.length === 0) return NextResponse.json({ error: "Elegí al menos un país." }, { status: 400 });
  if (!/^\d+(\.\d+)?$/.test(saldoMaximo) || Number(saldoMaximo) <= 0) {
    return NextResponse.json({ error: "El tope por inversor tiene que ser mayor a cero." }, { status: 400 });
  }
  if (!Number.isInteger(topeInversores) || topeInversores < 1 || topeInversores > 300) {
    return NextResponse.json({ error: "El máximo de inversores va de 1 a 300." }, { status: 400 });
  }
  try {
    const fideicomiso = await desplegarFideicomiso(nombre, simbolo, {
      compartirRegistro: true,
      paises,
      saldoMaximo,
      topeInversores,
    });
    return NextResponse.json({ fideicomiso });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo crear la emisión.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
