import { auth } from "@/auth";
import { AltaFideicomiso } from "@/components/AltaFideicomiso";
import { altaVacia } from "@/lib/altaFideicomiso";
import { datosDeFila, leerBorrador } from "@/lib/borradorFideicomiso";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function NuevoFideicomisoPage({ searchParams }: { searchParams: { id?: string } }) {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil !== "ADMIN") redirect("/cuenta");

  if (!searchParams.id) return <AltaFideicomiso inicial={altaVacia()} />;

  const fila = await leerBorrador(searchParams.id);
  if (!fila) notFound();
  if (fila.estadoAlta !== "BORRADOR") redirect(`/admin/fideicomisos/${fila.id}`);
  return <AltaFideicomiso inicial={datosDeFila(fila)} />;
}
