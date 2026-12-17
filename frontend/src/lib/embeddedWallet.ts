/**
 * Cartera local de la prueba. La clave queda en este navegador y se puede exportar.
 * No es custodia de la plataforma: el servidor no la ve.
 */

import { JsonRpcProvider, Wallet, getBytes, isHexString, toUtf8Bytes } from "ethers";

const STORAGE_KEY = "fidei.embeddedPk";
const RPC = process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545";

type RequestArgs = { method: string; params?: unknown[] };

export type EmbeddedProvider = {
  isEmbedded: true;
  request: (args: RequestArgs) => Promise<unknown>;
  on: () => void;
  removeListener: () => void;
};

let cached: { provider: EmbeddedProvider; address: string } | null = null;

export function embeddedAddress(): string | null {
  if (typeof window === "undefined") return null;
  const key = window.localStorage.getItem(STORAGE_KEY);
  if (!key) return cached?.address ?? null;
  return new Wallet(key).address;
}

export function exportEmbeddedKey(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

function loadWallet(): Wallet {
  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing) return new Wallet(existing);
  const created = Wallet.createRandom();
  window.localStorage.setItem(STORAGE_KEY, created.privateKey);
  return created;
}

export function getEmbeddedProvider(): EmbeddedProvider {
  if (cached) return cached.provider;
  const wallet = loadWallet();
  const rpc = new JsonRpcProvider(RPC);
  const signer = wallet.connect(rpc);

  const provider: EmbeddedProvider = {
    isEmbedded: true,
    on: () => undefined,
    removeListener: () => undefined,
    request: async ({ method, params }) => {
      if (method === "eth_accounts" || method === "eth_requestAccounts") {
        return [wallet.address];
      }
      if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") {
        return null;
      }
      if (method === "personal_sign") {
        const data = (params?.[0] ?? "0x") as string;
        const bytes = isHexString(data) ? getBytes(data) : toUtf8Bytes(String(data));
        return signer.signMessage(bytes);
      }
      if (method === "eth_sendTransaction") {
        const tx = (params?.[0] ?? {}) as {
          to?: string;
          data?: string;
          value?: string;
          gas?: string;
          gasLimit?: string;
        };
        const sent = await signer.sendTransaction({
          to: tx.to,
          data: tx.data,
          value: tx.value ? BigInt(tx.value) : undefined,
          gasLimit: tx.gas ?? tx.gasLimit,
        });
        return sent.hash;
      }
      return rpc.send(method, (params ?? []) as never[]);
    },
  };

  cached = { provider, address: wallet.address };
  return provider;
}
