/**
 * Sesión de cartera compartida.
 * Distingue Rabby (conejo) de MetaMask (zorro) con EIP-6963 y con las
 * marcas que cada extensión deja en el provider.
 */

"use client";

import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { ethers } from "ethers";
import { ContractAddresses, UserState, WalletKind } from "@/types/contracts";
import { getEmbeddedProvider } from "@/lib/embeddedWallet";

type Eip1193 = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
  isEmbedded?: boolean;
  isRabby?: boolean;
  isMetaMask?: boolean;
  providers?: Eip1193[];
};

type WalletInfo = { rdns?: string; name?: string; uuid?: string };

export interface DiscoveredWallet {
  kind: WalletKind;
  name: string;
  provider: Eip1193;
}

declare global {
  interface Window {
    ethereum?: Eip1193;
    rabby?: Eip1193;
  }
}

interface Web3ContextValue {
  user: UserState;
  provider: ethers.Provider | null;
  signer: ethers.Signer | null;
  contracts: ContractAddresses | null;
  wallets: DiscoveredWallet[];
  connectWallet: (kind?: WalletKind) => Promise<void>;
  disconnectWallet: () => void;
  getContract: (contractName: keyof ContractAddresses) => string;
}

const Web3Context = createContext<Web3ContextValue | null>(null);
const SAVED_WALLET = "fidei.walletKind";

const ANVIL_CHAIN_ID = "0x7a69";

/** Si la cartera está en otra red, pasa a Anvil. La agrega solo la primera vez que no la conoce. */
async function useAnvilChain(raw: Eip1193) {
  const current = await raw.request({ method: "eth_chainId" });
  if (typeof current === "string" && Number.parseInt(current, 16) === 31337) return;

  try {
    await raw.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: ANVIL_CHAIN_ID }],
    });
  } catch (error) {
    const code = (error as { code?: number }).code;
    if (code !== 4902) return;
    try {
      await raw.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: ANVIL_CHAIN_ID,
            chainName: "Anvil",
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: ["http://127.0.0.1:8545"],
          },
        ],
      });
    } catch {
      /* La cartera sigue en su red actual. La barra muestra cuál es. */
    }
  }
}

const DISCONNECTED: UserState = {
  address: null,
  balance: BigInt(0),
  isConnected: false,
  chainId: 31337,
  walletKind: null,
  walletName: null,
};

function classify(provider: Eip1193, info?: WalletInfo): WalletKind {
  const rdns = info?.rdns?.toLowerCase() ?? "";
  const name = info?.name?.toLowerCase() ?? "";
  if (provider.isEmbedded || rdns === "dev.fidei.embedded") return "embedded";
  if (provider.isRabby || rdns === "io.rabby" || name.includes("rabby") || name.includes("rabbit")) {
    return "rabby";
  }
  if (rdns === "io.metamask" || name.includes("metamask") || (provider.isMetaMask && !provider.isRabby)) {
    return "metamask";
  }
  return "other";
}

function displayName(kind: WalletKind, info?: WalletInfo): string {
  if (info?.name) return info.name;
  if (kind === "embedded") return "Cartera de prueba";
  if (kind === "rabby") return "Rabby";
  if (kind === "metamask") return "MetaMask";
  return "Cartera";
}

function walletKey(kind: WalletKind, info?: WalletInfo): string {
  return info?.uuid || info?.rdns || kind;
}

export function Web3Provider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserState>(DISCONNECTED);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [contracts, setContracts] = useState<ContractAddresses | null>(null);
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [ethereumProvider, setEthereumProvider] = useState<Eip1193 | null>(null);
  const walletKindRef = useRef<WalletKind | null>(null);
  const walletNameRef = useRef<string | null>(null);
  const known = useRef(new Map<string, DiscoveredWallet>());
  const restored = useRef(false);

  useEffect(() => {
    async function loadAddresses() {
      try {
        const response = await fetch("/config/contracts.local.json", { cache: "no-store" });
        const data = await response.json();
        setContracts(data.contracts);
      } catch {
        console.log("Local contracts config not found, using defaults");
      }
    }

    loadAddresses();
  }, []);

  const publishWallets = () => {
    const list = Array.from(known.current.values()).sort((a, b) => {
      const order = { embedded: 0, rabby: 1, metamask: 2, other: 3 };
      return order[a.kind] - order[b.kind];
    });
    setWallets(list);
  };

  const remember = (raw: Eip1193 | undefined, info?: WalletInfo) => {
    if (!raw?.request) return;
    const kind = classify(raw, info);
    const wallet: DiscoveredWallet = {
      kind,
      name: displayName(kind, info),
      provider: raw,
    };
    known.current.set(kind === "other" ? walletKey(kind, info) : kind, wallet);
    publishWallets();
    void restoreIfAuthorized(wallet);
  };

  const restoreIfAuthorized = async (wallet: DiscoveredWallet) => {
    if (restored.current) return;
    try {
      const accounts = (await wallet.provider.request({ method: "eth_accounts" })) as string[];
      if (!accounts?.[0] || restored.current) return;
      const saved = window.sessionStorage.getItem(SAVED_WALLET);
      if (saved && saved !== wallet.kind) return;
      const authorized = Array.from(known.current.values()).filter((item) => item.provider);
      if (!saved && authorized.length > 1) {
        const others = await Promise.all(
          authorized.map(async (item) => {
            const found = (await item.provider.request({ method: "eth_accounts" })) as string[];
            return Boolean(found?.[0]);
          })
        );
        if (others.filter(Boolean).length > 1) return;
      }
      restored.current = true;
      walletKindRef.current = wallet.kind;
      walletNameRef.current = wallet.name;
      setEthereumProvider(wallet.provider);
    } catch (error) {
      console.error("Failed to restore wallet:", error);
    }
  };

  useEffect(() => {
    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent<{ info: WalletInfo; provider: Eip1193 }>).detail;
      if (!detail?.provider) return;
      remember(detail.provider, detail.info);
    };

    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    remember(getEmbeddedProvider(), { rdns: "dev.fidei.embedded", name: "Cartera de prueba" });
    remember(window.rabby, { rdns: "io.rabby", name: "Rabby" });
    remember(window.ethereum);
    window.ethereum?.providers?.forEach((item) => remember(item));

    return () => window.removeEventListener("eip6963:announceProvider", onAnnounce);
  }, []);

  const applyAccount = async (ethProvider: ethers.BrowserProvider, address: string) => {
    const ethSigner = await ethProvider.getSigner();
    const balance = await ethProvider.getBalance(address);
    const network = await ethProvider.getNetwork();

    setProvider(ethProvider);
    setSigner(ethSigner);
    setUser({
      address,
      balance,
      isConnected: true,
      chainId: Number(network.chainId),
      walletKind: walletKindRef.current,
      walletName: walletNameRef.current,
    });
  };

  useEffect(() => {
    if (!ethereumProvider) return;

    const sync = async () => {
      try {
        const accounts = (await ethereumProvider.request({ method: "eth_accounts" })) as string[];
        if (!accounts?.[0]) {
          setUser(DISCONNECTED);
          setProvider(null);
          setSigner(null);
          return;
        }
        const ethProvider = new ethers.BrowserProvider(ethereumProvider);
        await applyAccount(ethProvider, accounts[0]);
      } catch (error) {
        console.error("Failed to sync wallet:", error);
      }
    };

    sync();
    ethereumProvider.on?.("accountsChanged", sync);
    ethereumProvider.on?.("chainChanged", sync);

    return () => {
      ethereumProvider.removeListener?.("accountsChanged", sync);
      ethereumProvider.removeListener?.("chainChanged", sync);
    };
  }, [ethereumProvider]);

  const connectWallet = async (kind?: WalletKind) => {
    const target =
      (kind ? wallets.find((wallet) => wallet.kind === kind) : undefined) ??
      (wallets.length === 1 ? wallets[0] : undefined);

    const raw = target?.provider ?? window.rabby ?? window.ethereum;
    if (!raw) {
      alert("No hay una cartera instalada. Instalá Rabby o MetaMask.");
      return;
    }

    const resolvedKind = target?.kind ?? classify(raw);
    const resolvedName = target?.name ?? displayName(resolvedKind);

    try {
      const accounts = (await raw.request({ method: "eth_requestAccounts" })) as string[];
      walletKindRef.current = resolvedKind;
      walletNameRef.current = resolvedName;
      window.sessionStorage.setItem(SAVED_WALLET, resolvedKind);
      restored.current = true;
      await useAnvilChain(raw);
      setEthereumProvider(raw);
      const ethProvider = new ethers.BrowserProvider(raw);
      await applyAccount(ethProvider, accounts[0]);
    } catch (error) {
      console.error("Failed to connect:", error);
    }
  };

  const disconnectWallet = () => {
    window.sessionStorage.removeItem(SAVED_WALLET);
    restored.current = true;
    walletKindRef.current = null;
    walletNameRef.current = null;
    setEthereumProvider(null);
    setUser(DISCONNECTED);
    setProvider(null);
    setSigner(null);
  };

  const getContract = (contractName: keyof ContractAddresses) => {
    if (!signer || !contracts) {
      throw new Error("Not connected or contracts not loaded");
    }

    const address = contracts[contractName];
    if (!address) {
      throw new Error(`Contract ${contractName} not found`);
    }

    return address;
  };

  return (
    <Web3Context.Provider
      value={{
        user,
        provider,
        signer,
        contracts,
        wallets,
        connectWallet,
        disconnectWallet,
        getContract,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error("useWeb3 debe usarse dentro de Web3Provider");
  }
  return context;
}
