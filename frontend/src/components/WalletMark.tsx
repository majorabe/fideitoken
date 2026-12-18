/**
 * Logos oficiales: el zorro sale del repositorio de la extensión de MetaMask
 * y el conejo de https://rabby.io/assets/logos/symbol-new.svg
 */

"use client";

import { WalletKind } from "@/types/contracts";
import { useWeb3 } from "@/hooks/useWeb3";

const LABEL: Record<WalletKind, string> = {
  metamask: "MetaMask",
  rabby: "Rabby",
  embedded: "Cartera de prueba",
  other: "Cartera",
};

const LOGO: Partial<Record<WalletKind, string>> = {
  metamask: "/wallets/metamask-fox.svg",
  rabby: "/wallets/rabby.svg",
};

export function walletLabel(kind: WalletKind | null, name?: string | null): string {
  if (name) return name;
  if (!kind) return "Cartera";
  return LABEL[kind];
}

export function WalletConnectButtons({
  fullWidth = false,
  soloExtension = false,
  onConnected,
}: {
  fullWidth?: boolean;
  soloExtension?: boolean;
  onConnected?: () => void;
}) {
  const { wallets, connectWallet } = useWeb3();
  const discovered = wallets.filter((wallet) => wallet.kind !== "embedded");
  const choices = soloExtension
    ? discovered
    : [{ kind: "embedded" as const, name: "Cartera de prueba" }, ...discovered];
  const width = fullWidth ? "w-full justify-center" : "";
  const hayMetaMask = discovered.some((wallet) => wallet.kind === "metamask");

  if (soloExtension && choices.length === 0) {
    return (
      <p className="max-w-xs text-xs text-slate-600">
        Para firmar instalá MetaMask o Rabby y conectala a Anvil. La cartera del inversor no se usa acá.
      </p>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${fullWidth ? "flex-col" : ""}`}>
      {choices.map((wallet) => {
        const etiqueta =
          wallet.kind === "metamask" ? "Firmar con MetaMask" : wallet.kind === "rabby" ? "Firmar con Rabby" : wallet.name;
        const primary = soloExtension ? wallet.kind === "metamask" || (!hayMetaMask && wallet.kind === "rabby") : wallet.kind === "embedded";
        return (
          <button
            key={wallet.kind + wallet.name}
            onClick={() => {
              void connectWallet(wallet.kind);
              onConnected?.();
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${width} ${
              primary
                ? "bg-primary-700 text-white hover:bg-primary-800"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <WalletMark kind={wallet.kind} className="h-5 w-5" labelled={false} />
            {etiqueta}
          </button>
        );
      })}
    </div>
  );
}

export function WalletMark({
  kind,
  className = "h-5 w-5",
  labelled = true,
}: {
  kind: WalletKind | null;
  className?: string;
  labelled?: boolean;
}) {
  const src = kind ? LOGO[kind] : undefined;

  if (!src) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        aria-label={labelled ? "Cartera" : undefined}
        aria-hidden={labelled ? undefined : true}
        role={labelled ? "img" : undefined}
      >
        <title>Cartera</title>
        <rect x="3" y="7" width="18" height="12" rx="2" fill="#6D28D9" />
        <rect x="3" y="5" width="12" height="4" rx="1" fill="#A78BFA" />
      </svg>
    );
  }

  return (
    <img
      src={src}
      alt={labelled ? LABEL[kind!] : ""}
      className={`${className} object-contain`}
    />
  );
}
