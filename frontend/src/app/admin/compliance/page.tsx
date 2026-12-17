import { listarFideicomisos } from "@/lib/fideicomisos";
import { redirect } from "next/navigation";

export default async function AdminCompliancePage() {
  const lista = await listarFideicomisos();
  redirect(lista[0] ? `/admin/fideicomisos/${lista[0].id}?tab=cumplimiento` : "/admin");
}
