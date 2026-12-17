import { auth } from "@/auth";
import { CarteraInversor } from "@/components/CarteraInversor";
import { SignOutButton } from "@/components/SignOutButton";
import { prisma } from "@/lib/prisma";
import { historial } from "@/lib/reglas";
import { Contract, JsonRpcProvider, formatUnits, getAddress } from "ethers";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function CarteraPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.user.perfil === "ADMIN") redirect("/admin");
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user?.walletAddress) redirect("/cuenta");

  const fideicomisos = await prisma.fideicomiso.findMany({ orderBy: { createdAt: "asc" } });
  const rpc = (process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545").replace("localhost", "127.0.0.1");
  const provider = new JsonRpcProvider(rpc);
  const wallet = getAddress(user.walletAddress);
  const filas = [];
  const movimientos = [];
  for (const item of fideicomisos) {
    const token = new Contract(
      item.token,
      [
        "function balanceOf(address) view returns (uint256)",
        "function decimals() view returns (uint8)",
        "function identityRegistry() view returns (address)",
      ],
      provider
    );
    const registry = new Contract(await token.identityRegistry(), ["function isVerified(address) view returns (bool)"], provider);
    const decimals = Number(await token.decimals());
    filas.push({
      id: item.id,
      nombre: item.nombre,
      simbolo: item.simbolo,
      saldo: formatUnits(await token.balanceOf(wallet), decimals),
      verificado: Boolean(await registry.isVerified(wallet)),
    });
    const historia = await historial(item.token, wallet);
    movimientos.push(...historia);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-poppins text-4xl font-bold">Cartera</h1>
            <p className="mt-2 break-all font-mono text-sm text-slate-600">{wallet}</p>
          </div>
          <SignOutButton />
        </div>
        <CarteraInversor fideicomisos={filas} movimientos={movimientos} />
        <Link href="/cuenta" className="mt-8 inline-flex text-sm text-primary-800 underline">
          Volver a tu cuenta
        </Link>
      </div>
    </div>
  );
}
