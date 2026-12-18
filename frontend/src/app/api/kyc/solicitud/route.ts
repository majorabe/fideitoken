import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { avisar } from "@/lib/avisos";
import { ORIGENES_FONDOS } from "@/lib/inversionCalculo";
import { paisPorNombre } from "@/lib/paises";
import { prisma } from "@/lib/prisma";

function limpio(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function mayorDeEdad(fecha: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const nacimiento = new Date(`${fecha}T00:00:00`);
  if (Number.isNaN(nacimiento.getTime())) return false;
  const limite = new Date();
  limite.setFullYear(limite.getFullYear() - 18);
  return nacimiento <= limite;
}

function documentoValido(valor: string) {
  const digitos = valor.replace(/\D/g, "");
  return digitos.length === 7 || digitos.length === 8 || digitos.length === 11;
}

async function guardarDni(userId: string, cual: "frente" | "dorso", archivo: File) {
  const nombre = archivo.name.toLowerCase();
  const esArchivo = ["image/jpeg", "image/png", "application/pdf"].includes(archivo.type) || /\.(jpe?g|png|pdf)$/.test(nombre);
  if (!esArchivo) throw new Error("El documento tiene que ser una foto o un PDF.");
  if (archivo.size > 8 * 1024 * 1024) throw new Error("Cada archivo puede pesar hasta 8 MB.");
  const extension = nombre.endsWith(".png") ? "png" : nombre.endsWith(".pdf") ? "pdf" : "jpg";
  const carpeta = path.join(process.cwd(), "data", "kyc", userId);
  await mkdir(carpeta, { recursive: true });
  await writeFile(path.join(carpeta, `${cual}.${extension}`), Buffer.from(await archivo.arrayBuffer()));
  return archivo.name.replace(/[^\w.\- ()áéíóúñÁÉÍÓÚÑ]/g, "") || `${cual}.${extension}`;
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
  const actual = await prisma.kycSolicitud.findUnique({ where: { userId: user.id } });
  if (actual?.estado === "APROBADO") {
    return NextResponse.json({ error: "Esta verificación ya está aprobada." }, { status: 409 });
  }

  const multipart = (request.headers.get("content-type") ?? "").includes("multipart/form-data");
  let nombre = "";
  let apellido = "";
  let documento = "";
  let pais = "";
  let origenFondos = "";
  let fechaNacimiento = "";
  let domicilio = "";
  let pep = false;
  let archivoNombre = actual?.archivoNombre ?? "";
  let dniDorsoNombre = actual?.dniDorsoNombre ?? "";

  try {
    if (multipart) {
      const form = await request.formData();
      nombre = limpio(form.get("nombre"), 80);
      apellido = limpio(form.get("apellido"), 80);
      documento = limpio(form.get("documento"), 40);
      pais = limpio(form.get("pais"), 40);
      origenFondos = limpio(form.get("origenFondos"), 80);
      fechaNacimiento = limpio(form.get("fechaNacimiento"), 10);
      domicilio = limpio(form.get("domicilio"), 160);
      pep = form.get("pep") === "si";
      const frente = form.get("frente");
      const dorso = form.get("dorso");
      if (frente instanceof File && frente.size > 0) archivoNombre = await guardarDni(user.id, "frente", frente);
      if (dorso instanceof File && dorso.size > 0) dniDorsoNombre = await guardarDni(user.id, "dorso", dorso);
    } else {
      const body = (await request.json()) as Record<string, unknown>;
      nombre = limpio(body.nombre, 120);
      documento = limpio(body.documento, 40);
      pais = limpio(body.pais, 40);
      origenFondos = limpio(body.origenFondos, 240);
      archivoNombre = limpio(body.archivoNombre, 180);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "No pudimos guardar los documentos.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const elegido = paisPorNombre(pais);
  if (!nombre || !documento || !origenFondos || !elegido) {
    return NextResponse.json({ error: "Completá nombre, documento, país y origen de los fondos." }, { status: 400 });
  }
  if (multipart) {
    if (apellido.length < 2) return NextResponse.json({ error: "Completá el apellido." }, { status: 400 });
    if (!documentoValido(documento)) return NextResponse.json({ error: "El DNI tiene 7 u 8 números, o el CUIT tiene 11." }, { status: 400 });
    if (!mayorDeEdad(fechaNacimiento)) return NextResponse.json({ error: "Tenés que ser mayor de 18 años." }, { status: 400 });
    if (domicilio.length < 5) return NextResponse.json({ error: "Completá el domicilio." }, { status: 400 });
    if (!ORIGENES_FONDOS.includes(origenFondos as (typeof ORIGENES_FONDOS)[number])) {
      return NextResponse.json({ error: "Elegí el origen de los fondos." }, { status: 400 });
    }
    if (!archivoNombre || !dniDorsoNombre) {
      return NextResponse.json({ error: "Adjuntá el frente y el dorso del DNI." }, { status: 400 });
    }
  }

  const data = multipart
    ? {
        nombre,
        apellido,
        documento,
        pais: elegido.nombre,
        paisCodigo: elegido.codigo,
        origenFondos,
        fechaNacimiento,
        domicilio,
        pep,
        archivoNombre: archivoNombre || null,
        dniDorsoNombre,
        estado: "PENDIENTE",
        motivo: null,
      }
    : {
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
  await avisar(user.id, user.email, {
    titulo: "Recibimos tu verificación",
    cuerpo: "Estamos revisando tus datos. Suele tardar hasta 48 h hábiles. Te avisamos por email cuando haya una respuesta.",
    href: "/cuenta",
  });
  return NextResponse.json({ solicitud });
}
