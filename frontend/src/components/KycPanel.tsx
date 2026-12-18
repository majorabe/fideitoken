"use client";

import { FormEvent, useState } from "react";
import { Contract, Interface, Provider } from "ethers";
import { useWeb3 } from "@/hooks/useWeb3";
import { exportEmbeddedKey } from "@/lib/embeddedWallet";

interface PreparedClaim {
  wallet: string;
  identity: string;
  issuer: string;
  topic: string;
  signature: string;
  data: string;
  verified: boolean;
}

async function readVerified(registry: string, wallet: string, runner: Provider): Promise<boolean> {
  const iface = new Interface(["function isVerified(address) view returns (bool)"]);
  const raw = await runner.call({ to: registry, data: iface.encodeFunctionData("isVerified", [wallet]) });
  return iface.decodeFunctionResult("isVerified", raw)[0] as boolean;
}

export function KycPanel({ mode }: { mode: "self" | "agent" }) {
  const { user, signer, provider, contracts } = useWeb3();
  const [target, setTarget] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [identity, setIdentity] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [exported, setExported] = useState<string | null>(null);

  const registry = contracts?.identityRegistry;
  const ready = Boolean(registry && contracts?.idFactory && contracts?.claimIssuer);

  const wallet = mode === "self" ? user.address : target;

  async function refresh(address: string) {
    if (!registry || !provider) return;
    const ok = await readVerified(registry, address, provider);
    setVerified(ok);
  }

  async function approve(event?: FormEvent) {
    event?.preventDefault();
    if (!wallet) {
      setError(mode === "self" ? "Conectá la cartera." : "Escribí la dirección.");
      return;
    }
    if (mode === "agent" && !/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
      setError("La cartera tiene que ser una dirección de 20 bytes.");
      return;
    }
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const response = await fetch("/api/kyc/approve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wallet }),
      });
      const body = (await response.json()) as PreparedClaim & { error?: string };
      if (!response.ok) throw new Error(body.error || "No se pudo preparar el KYC.");
      setIdentity(body.identity);

      const sameWallet = user.address?.toLowerCase() === body.wallet.toLowerCase();
      if (sameWallet && signer) {
        const identityContract = new Contract(
          body.identity,
          ["function addClaim(uint256,uint256,address,bytes,bytes,string) returns (bytes32)"],
          signer
        );
        const tx = await identityContract.addClaim(BigInt(body.topic), 1, body.issuer, body.signature, body.data, "");
        setStatus("Confirmá la transacción. Estamos guardando el claim…");
        await tx.wait();
        setStatus("KYC guardado en la identidad. El token ya puede aceptar esta cartera.");
      } else {
        setStatus(
          "La plataforma registró la identidad y firmó el claim. El inversor tiene que entrar con esa cartera y guardar el claim."
        );
      }
      if (provider && registry) {
        const ok = await readVerified(registry, body.wallet, provider);
        setVerified(ok);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo completar el KYC.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card-clean space-y-5">
      {!ready && (
        <p className="text-sm text-amber-800 bg-amber-50 rounded-custom px-4 py-3">
          Falta la suite de identidad en este Anvil. Desde la raíz del repo: forge build y después
          npx ts-node scripts/deploy-local.ts
        </p>
      )}

      {mode === "self" ? (
        <div className="text-sm text-slate-600">
          <p>
            La plataforma firma el KYC. Esta cartera guarda el claim en su identidad. Los datos
            personales no se suben.
          </p>
          {user.walletKind === "embedded" && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setExported(exportEmbeddedKey())}
                className="text-sm font-medium text-primary-800 hover:underline"
              >
                Exportar la clave de esta cartera
              </button>
              {exported && (
                <p className="mt-2 break-all rounded-custom bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
                  {exported}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <form id="kyc-agent" onSubmit={approve} className="space-y-3">
          <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
          <label className="obligatorio block text-sm font-medium text-slate-700" htmlFor="wallet">
            Cartera del inversor
          </label>
          <input
            id="wallet"
            value={target}
            onChange={(event) => setTarget(event.target.value.trim())}
            placeholder="0x..."
            required
            pattern="0x[a-fA-F0-9]{40}"
            title="Dirección de 20 bytes"
            className="w-full rounded-custom border border-slate-200 px-3 py-2 font-mono text-sm"
          />
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type={mode === "agent" ? "submit" : "button"}
          form={mode === "agent" ? "kyc-agent" : undefined}
          onClick={mode === "self" ? () => void approve() : undefined}
          disabled={busy || !ready || (mode === "self" && !user.isConnected)}
          className="rounded-full bg-primary-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? "Trabajando…" : mode === "self" ? "Verificar esta cartera" : "Aprobar KYC"}
        </button>
        {wallet && registry && provider && (
          <button
            type="button"
            onClick={() => void refresh(wallet)}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700"
          >
            Consultar estado
          </button>
        )}
        {verified !== null && (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              verified ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
            }`}
          >
            {verified ? "Verificada" : "Sin claim válido"}
          </span>
        )}
      </div>

      {identity && <p className="font-mono text-xs text-slate-500 break-all">Identidad {identity}</p>}
      {contracts?.kycSigningKey && (
        <p className="font-mono text-xs text-slate-500 break-all">
          Firma la plataforma con {contracts.kycSigningKey}. No es la cuenta que desplegó.
        </p>
      )}
      {status && <p className="text-sm text-slate-700">{status}</p>}
      {error && <p className="text-sm text-red-700">{error}</p>}
      <p className="text-sm text-slate-500">
        Si se pierde la clave, se repite el KYC con una cartera nueva y un agente del token mueve el
        saldo con recoveryAddress. La plataforma no guarda la clave del inversor.
      </p>
    </div>
  );
}
