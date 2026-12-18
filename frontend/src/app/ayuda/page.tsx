import { auth } from "@/auth";
import Link from "next/link";
import { redirect } from "next/navigation";

const PREGUNTAS = [
  ["¿Qué es un token de fideicomiso?", "Es la forma digital de tu parte en un fideicomiso. Cada token representa una porción del proyecto y te da derecho a las rentas que se repartan."],
  ["¿Por qué piden verificar la identidad?", "Porque solo puede invertir quien acreditó quién es y de dónde vienen los fondos. Se hace una vez y sirve para todos los fideicomisos."],
  ["¿Cuándo cobro?", "Cuando la administración publica una renta. Te avisamos por email y el cobro aparece en Mis cobros, con un botón para cobrarlo."],
  ["¿Qué pasa si pierdo el acceso?", "La cuenta se recupera con una nueva verificación de identidad. Escribinos desde el correo con el que entraste y volvemos a revisar tus datos antes de habilitar una cuenta nueva."],
];

export default async function AyudaInversorPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="font-poppins text-4xl font-bold">¿Tenés dudas?</h1>
        <div className="mt-8 space-y-4">
          {PREGUNTAS.map(([pregunta, respuesta]) => (
            <article key={pregunta} className="card-clean">
              <h2 className="font-poppins text-lg font-bold">{pregunta}</h2>
              <p className="mt-2 text-slate-600">{respuesta}</p>
            </article>
          ))}
        </div>
        <Link href="/cuenta" className="mt-6 inline-block text-sm text-primary-800 underline">
          Volver a tu cuenta
        </Link>
      </div>
    </div>
  );
}
