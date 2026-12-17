"use client";

import { useEffect, useState } from "react";
import { Contract, keccak256, toUtf8Bytes } from "ethers";
import { useWeb3 } from "@/hooks/useWeb3";
import { WalletConnectButtons } from "@/components/WalletMark";

const ACCOUNT_ONE = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const ADMIN_ROLE = keccak256(toUtf8Bytes("ADMIN_ROLE"));

export function AdminChainRole() {
  const { user, provider, contracts } = useWeb3();
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    if (!user.address || !provider || !contracts) return;
    let cancelled = false;
    const address = user.address;

    async function read() {
      const next: string[] = [];
      if (contracts?.accessControl) {
        const access = new Contract(
          contracts.accessControl,
          ["function hasRole(bytes32,address) view returns (bool)"],
          provider
        );
        const admin = (await access.hasRole(ADMIN_ROLE, address)) as boolean;
        next.push(admin ? "AccessControl: tiene ADMIN_ROLE" : "AccessControl: sin ADMIN_ROLE");
      }
      for (const [label, addressOf] of [
        ["Token", contracts?.token],
        ["Identity Registry", contracts?.identityRegistry],
      ] as const) {
        if (!addressOf) continue;
        const contract = new Contract(
          addressOf,
          ["function isAgent(address) view returns (bool)"],
          provider
        );
        const agent = (await contract.isAgent(address)) as boolean;
        next.push(agent ? `${label}: es agente` : `${label}: no es agente`);
      }
      if (!cancelled) setLines(next);
    }

    void read().catch(() => {
      if (!cancelled) setLines(["No se pudo leer el rol en el contrato."]);
    });
    return () => {
      cancelled = true;
    };
  }, [user.address, provider, contracts]);

  const isAccountOne = user.address?.toLowerCase() === ACCOUNT_ONE.toLowerCase();
  const ready = lines.length > 0 && lines.every((line) => line.includes("tiene") || line.includes("es agente"));

  return (
    <section className="card-clean mb-8 space-y-3">
      <p className="text-sm uppercase tracking-wide text-primary-500">Firma on-chain</p>
      <p className="text-slate-700">
        La admin firma con MetaMask, cuenta 1 de Anvil ({ACCOUNT_ONE}).
      </p>
      {!user.isConnected && <WalletConnectButtons />}
      {user.isConnected && !isAccountOne && (
        <p className="text-sm text-amber-800">
          Esta cartera es {user.address}. Cambiá a la cuenta 1 para operar.
        </p>
      )}
      {isAccountOne && (
        <ul className="text-sm text-slate-700">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {isAccountOne && lines.length > 0 && !ready && (
        <p className="text-sm text-amber-800">
          Tu email es de administración pero esta wallet no tiene el rol de agente o admin.
        </p>
      )}
    </section>
  );
}
