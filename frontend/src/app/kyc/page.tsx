"use client";

import { KycPanel } from "@/components/KycPanel";
import { useWeb3 } from "@/hooks/useWeb3";

export default function KycPage() {
  const { user } = useWeb3();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="mb-2 font-poppins text-4xl font-bold">Identidad</h1>
        <p className="mb-8 text-primary-500">
          {user.isConnected
            ? "Esta cartera pide el KYC y guarda el claim firmado por la plataforma."
            : "Conectá la cartera de prueba o MetaMask para verificarla."}
        </p>
        <KycPanel mode="self" />
      </div>
    </div>
  );
}
