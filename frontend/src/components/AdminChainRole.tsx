"use client";

import { useEffect, useState } from "react";
import { Contract, keccak256, toUtf8Bytes } from "ethers";
import { useWeb3 } from "@/hooks/useWeb3";
import { WalletConnectButtons } from "@/components/WalletMark";
import { shortAddress } from "@/utils/formatting";
import { CUENTA_AGENTE, CUENTA_EMISOR, CUENTA_PROPIETARIA, etiquetaCuentaAnvil } from "@/lib/cuentasAnvil";
const ADMIN_ROLE = keccak256(toUtf8Bytes("ADMIN_ROLE"));

const AYUDA_TOKEN = "Puede operar el token (emitir, congelar, recuperar)";
const AYUDA_REGISTRO = "Puede registrar inversores verificados";

type Capacidad = { id: string; texto: string; ayuda: string; ok: boolean };

export function AdminChainRole() {
  const { user, provider, contracts } = useWeb3();
  const [lines, setLines] = useState<Capacidad[]>([]);

  useEffect(() => {
    if (!user.address || !provider || !contracts) return;
    let cancelled = false;
    const address = user.address;

    async function read() {
      const next: Capacidad[] = [];
      if (contracts?.accessControl) {
        const access = new Contract(
          contracts.accessControl,
          ["function hasRole(bytes32,address) view returns (bool)"],
          provider
        );
        const admin = (await access.hasRole(ADMIN_ROLE, address)) as boolean;
        next.push({
          id: "access",
          texto: admin ? "Puede configurar el contrato de acceso" : "No puede configurar el contrato de acceso",
          ayuda: "ADMIN_ROLE en AccessControl",
          ok: admin,
        });
      }
      const token = contracts?.token;
      if (token) {
        const contract = new Contract(token, ["function isAgent(address) view returns (bool)"], provider);
        const agent = (await contract.isAgent(address)) as boolean;
        next.push({
          id: "token",
          texto: agent ? AYUDA_TOKEN : "No puede operar el token",
          ayuda: AYUDA_TOKEN,
          ok: agent,
        });
      }
      const registry = contracts?.identityRegistry;
      if (registry) {
        const contract = new Contract(registry, ["function isAgent(address) view returns (bool)"], provider);
        const agent = (await contract.isAgent(address)) as boolean;
        next.push({
          id: "registry",
          texto: agent ? AYUDA_REGISTRO : "No puede registrar inversores verificados",
          ayuda: AYUDA_REGISTRO,
          ok: agent,
        });
      }
      if (!cancelled) setLines(next);
    }

    void read().catch(() => {
      if (!cancelled) {
        setLines([{ id: "error", texto: "No se pudo leer el rol en el contrato.", ayuda: "", ok: false }]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user.address, provider, contracts]);

  const actual = user.address?.toLowerCase();
  const isAccountOne = actual === CUENTA_AGENTE.toLowerCase();
  const ready = lines.length > 0 && lines.every((line) => line.ok);
  const cuenta = etiquetaCuentaAnvil(user.address);

  return (
    <section className="card-clean mb-8 space-y-3">
      <p className="text-sm uppercase tracking-wide text-primary-500">Quién firma</p>
      <p className="text-slate-700">
        Tu email es Administración: abre este panel. No es una wallet. Para firmar conectá MetaMask o Rabby en Anvil.
        La cuenta 1 ({shortAddress(CUENTA_AGENTE)}) es el agente. La cuenta 0 ({shortAddress(CUENTA_PROPIETARIA)}) es la propietaria y despliega. La cuenta 2 ({shortAddress(CUENTA_EMISOR)}) firma el KYC desde el servidor: no la conectes.
      </p>
      {!user.isConnected && <WalletConnectButtons soloExtension />}
      {user.isConnected && user.walletKind === "embedded" && (
        <p className="text-sm text-amber-800">
          Conectaste la cartera de prueba del navegador. Esa es del inversor. Usá Cambiar, en la barra, y firmá con MetaMask.
        </p>
      )}
      {user.isConnected && user.walletKind !== "embedded" && !isAccountOne && (
        <p className="text-sm text-amber-800">
          {cuenta ? `Conectada: ${cuenta}.` : `Esta cartera es ${shortAddress(user.address)}.`} Para emitir, congelar y recuperar, elegí la cuenta 1 en MetaMask.
        </p>
      )}
      {isAccountOne && (
        <ul className="text-sm text-slate-700">
          {lines.map((line) => (
            <li key={line.id} title={line.ayuda || undefined} className={line.ayuda ? "cursor-help" : undefined}>
              {line.texto}
            </li>
          ))}
        </ul>
      )}
      {isAccountOne && lines.length > 0 && !ready && (
        <p className="text-sm text-amber-800">
          La cuenta 1 está conectada, pero el contrato no la reconoce como agente. Volvé a desplegar la suite en Anvil.
        </p>
      )}
    </section>
  );
}
