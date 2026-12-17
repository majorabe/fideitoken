import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "@/components/SignOutButton";
import { VerificacionInversor } from "@/components/VerificacionInversor";
import { JsonRpcProvider, formatEther } from "ethers";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function CuentaPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil === "ADMIN") redirect("/admin");

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { kyc: true },
  });
  let balance = "0";
  if (user?.walletAddress) {
    const rpc = (process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545").replace(
      "localhost",
      "127.0.0.1"
    );
    const provider = new JsonRpcProvider(rpc);
    balance = formatEther(await provider.getBalance(user.walletAddress));
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="font-poppins text-4xl font-bold">Tu cuenta</h1>
          <SignOutButton />
        </div>
        <section className="card-clean space-y-3">
          <p className="text-sm uppercase tracking-wide text-primary-500">Inversor</p>
          <p>{session.user.email}</p>
          <p className="font-mono text-sm break-all">
            {user?.walletAddress ?? "La wallet de prueba todavía no está creada."}
          </p>
          <p className="text-slate-600">{balance} ETH de gas en Anvil</p>
          <p className="text-sm text-slate-500">
            La clave de esta wallet está cifrada en la base local. Es solo para la prueba. La
            administración firma con MetaMask, no con esta clave.
          </p>
        </section>
        <VerificacionInversor
          inicial={
            user?.kyc
              ? {
                  nombre: user.kyc.nombre,
                  documento: user.kyc.documento,
                  pais: user.kyc.pais,
                  origenFondos: user.kyc.origenFondos,
                  archivoNombre: user.kyc.archivoNombre,
                  estado: user.kyc.estado,
                  motivo: user.kyc.motivo,
                  identityAddress: user.kyc.identityAddress,
                  confirmTx: user.kyc.confirmTx,
                  habilitado: user.kyc.habilitado,
                }
              : null
          }
        />
        <div className="mt-6 flex gap-3 text-sm">
          <Link href="/kyc" className="text-primary-800 underline">
            Identidad
          </Link>
          <Link href="/cuenta/cartera" className="text-primary-800 underline">
            Cartera
          </Link>
          <Link href="/cuenta/distribuciones" className="text-primary-800 underline">
            Distribuciones
          </Link>
        </div>
      </div>
    </div>
  );
}
