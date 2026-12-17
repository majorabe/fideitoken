/**
 * Roles de agente y registros de claims de un fideicomiso.
 * El dueño del token es la cuenta que desplegó la suite.
 */

import { Contract, JsonRpcProvider, Wallet, getAddress } from "ethers";
import * as fs from "fs";
import * as path from "path";

const DEPLOYER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const STAFF = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

const TOKEN_ABI = [
  "function identityRegistry() view returns (address)",
  "function isAgent(address) view returns (bool)",
  "function addAgent(address)",
  "function removeAgent(address)",
];

const REGISTRY_ABI = [
  "function isAgent(address) view returns (bool)",
  "function addAgent(address)",
  "function removeAgent(address)",
  "function issuersRegistry() view returns (address)",
  "function topicsRegistry() view returns (address)",
];

const TIR_ABI = ["function getTrustedIssuers() view returns (address[])"];
const CTR_ABI = ["function getClaimTopics() view returns (uint256[])"];

export type RolesVista = {
  token: string;
  registry: string;
  agenteCuenta1: boolean;
  emisores: string[];
  topics: string[];
};

function providerOf() {
  const file = path.join(process.cwd(), "public", "config", "contracts.local.json");
  const config = JSON.parse(fs.readFileSync(file, "utf8")) as { rpc: string };
  return new JsonRpcProvider(config.rpc.replace("localhost", "127.0.0.1"), 31337, {
    staticNetwork: true,
    cacheTimeout: -1,
  });
}

async function enviar(
  provider: JsonRpcProvider,
  send: (wallet: Wallet, nonce: number) => Promise<{ hash: string; wait: () => Promise<unknown> }>
) {
  const wallet = new Wallet(DEPLOYER_KEY, provider);
  const nonce = await provider.getTransactionCount(wallet.address, "pending");
  const tx = await send(wallet, nonce);
  await tx.wait();
  return tx.hash;
}

export async function leerRoles(tokenAddress: string): Promise<RolesVista> {
  const provider = providerOf();
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const registryAddress = getAddress((await token.identityRegistry()) as string);
  const registry = new Contract(registryAddress, REGISTRY_ABI, provider);
  const tir = new Contract(await registry.issuersRegistry(), TIR_ABI, provider);
  const ctr = new Contract(await registry.topicsRegistry(), CTR_ABI, provider);
  const emisores = ((await tir.getTrustedIssuers()) as string[]).map((item) => getAddress(item));
  const topics = ((await ctr.getClaimTopics()) as bigint[]).map((item) => item.toString());
  return {
    token: getAddress(tokenAddress),
    registry: registryAddress,
    agenteCuenta1: Boolean(await token.isAgent(STAFF)),
    emisores,
    topics,
  };
}

export async function cambiarAgente(tokenAddress: string, address: string, otorgar: boolean) {
  const provider = providerOf();
  const wallet = getAddress(address);
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const registryAddress = getAddress((await token.identityRegistry()) as string);
  const registry = new Contract(registryAddress, REGISTRY_ABI, provider);
  const hashes: string[] = [];

  const yaToken = Boolean(await token.isAgent(wallet));
  if (otorgar !== yaToken) {
    hashes.push(
      await enviar(provider, (signer, nonce) => {
        const contract = new Contract(tokenAddress, TOKEN_ABI, signer);
        return otorgar ? contract.addAgent(wallet, { nonce }) : contract.removeAgent(wallet, { nonce });
      })
    );
  }

  const yaRegistro = Boolean(await registry.isAgent(wallet));
  if (otorgar !== yaRegistro) {
    hashes.push(
      await enviar(provider, (signer, nonce) => {
        const contract = new Contract(registryAddress, REGISTRY_ABI, signer);
        return otorgar ? contract.addAgent(wallet, { nonce }) : contract.removeAgent(wallet, { nonce });
      })
    );
  }

  return { hashes, otorgado: otorgar, wallet };
}
