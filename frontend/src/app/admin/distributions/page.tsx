import { listarFideicomisos } from "@/lib/fideicomisos";
import { redirect } from "next/navigation";

export default async function AdminDistributionsPage() {
  const lista = await listarFideicomisos();
  redirect(lista[0] ? `/admin/fideicomisos/${lista[0].id}?tab=distribuciones` : "/admin");
}
