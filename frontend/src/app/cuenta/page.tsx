import { auth } from "@/auth";
import { ExperienciaInversor } from "@/components/ExperienciaInversor";
import { cargarPanel } from "@/lib/panelInversor";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CuentaPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil === "ADMIN") redirect("/admin");
  const panel = await cargarPanel(session.user.email);
  if (!panel) redirect("/");
  return (
    <div className="min-h-screen bg-background text-foreground">
      <ExperienciaInversor panel={panel} />
    </div>
  );
}
