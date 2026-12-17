import { auth } from "@/auth";
import { AdminChainRole } from "@/components/AdminChainRole";
import { RecuperarWallet } from "@/components/RecuperarWallet";
import { SignOutButton } from "@/components/SignOutButton";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function RecuperacionPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil !== "ADMIN") redirect("/cuenta");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-poppins text-4xl font-bold">Recuperar wallet</h1>
            <p className="mt-2 text-slate-600">
              El inversor sigue entrando con el mismo email. La plataforma mueve el saldo a una wallet nueva.
            </p>
          </div>
          <SignOutButton />
        </div>
        <AdminChainRole />
        <RecuperarWallet />
        <Link href="/admin" className="mt-8 inline-flex text-sm text-primary-800 underline">
          Volver a fideicomisos
        </Link>
      </div>
    </div>
  );
}
