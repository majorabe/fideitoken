/**
 * Controles de agente sobre el token: pausa, congelamiento y recovery de wallet.
 * La cuenta 1 es agente. La cuenta 2 es la management key de la plataforma en el ONCHAINID.
 * La clave cifrada del inversor existe solo en esta prueba local.
 */

import { AbiCoder, Contract, JsonRpcProvider, Wallet, getAddress, keccak256, parseEther } from "ethers";
import * as fs from "fs";
import * as path from "path";
import { prisma } from "@/lib/prisma";
import { decryptPrivateKey, encryptPrivateKey } from "@/lib/devWallet";

const DEPLOYER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const STAFF_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const PLATFORM_KEY = "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a";
const PLATFORM = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";

const TOKEN_ABI = [
  "function pause()",
  "function unpause()",
  "function paused() view returns (bool)",
  "function balanceOf(address) view returns (uint256)",
  "function setAddressFrozen(address,bool)",
  "function isFrozen(address) view returns (bool)",
  "function recoveryAddress(address,address,address) returns (bool)",
  "function identityRegistry() view returns (address)",
];

const REGISTRY_ABI = [
  "function contains(address) view returns (bool)",
  "function identity(address) view returns (address)",
  "function investorCountry(address) view returns (uint16)",
  "function registerIdentity(address,address,uint16)",
  "function deleteIdentity(address)",
];

const IDENTITY_ABI = [
  "function keyHasPurpose(bytes32,uint256) view returns (bool)",
  "function addKey(bytes32,uint256,uint256) returns (bool)",
];

function providerOf() {
  const file = path.join(process.cwd(), "public", "config", "contracts.local.json");
  const config = JSON.parse(fs.readFileSync(file, "utf8")) as { rpc: string };
  return new JsonRpcProvider(config.rpc.replace("localhost", "127.0.0.1"), 31337, {
    staticNetwork: true,
    cacheTimeout: -1,
  });
}

function llave(address: string) {
  return keccak256(AbiCoder.defaultAbiCoder().encode(["address"], [getAddress(address)]));
}

async function enviar(
  provider: JsonRpcProvider,
  key: string,
  send: (wallet: Wallet, nonce: number) => Promise<{ hash: string; wait: () => Promise<{ hash: string } | null> }>
) {
  const wallet = new Wallet(key, provider);
  const nonce = await provider.getTransactionCount(wallet.address, "pending");
  const tx = await send(wallet, nonce);
  const receipt = await tx.wait();
  return receipt?.hash ?? tx.hash;
}

async function asegurarLlave(provider: JsonRpcProvider, identity: string, signerKey: string, target: string) {
  const key = llave(target);
  const reader = new Contract(identity, IDENTITY_ABI, provider);
  if (await reader.keyHasPurpose(key, 1)) return null;
  return enviar(provider, signerKey, (wallet, nonce) =>
    new Contract(identity, IDENTITY_ABI, wallet).addKey(key, 1, 1, { nonce })
  );
}

export async function cambiarPausa(tokenAddress: string, pausar: boolean) {
  const provider = providerOf();
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const paused = Boolean(await token.paused());
  if (paused === pausar) return { hash: null as string | null, pausado: paused };
  const hash = await enviar(provider, STAFF_KEY, (wallet, nonce) => {
    const contract = new Contract(tokenAddress, TOKEN_ABI, wallet);
    return pausar ? contract.pause({ nonce }) : contract.unpause({ nonce });
  });
  return { hash, pausado: pausar };
}

export async function cambiarCongelamiento(tokenAddress: string, wallet: string, congelar: boolean) {
  const provider = providerOf();
  const address = getAddress(wallet);
  const hash = await enviar(provider, STAFF_KEY, (signer, nonce) =>
    new Contract(tokenAddress, TOKEN_ABI, signer).setAddressFrozen(address, congelar, { nonce })
  );
  return { hash, congelado: congelar };
}

export async function buscarInversor(email: string) {
  const user = await prisma.user.findUnique({ where: { email }, include: { kyc: true } });
  if (!user?.walletAddress) return null;
  const provider = providerOf();
  const fideicomisos = await prisma.fideicomiso.findMany({ orderBy: { createdAt: "asc" } });
  const tenencias = [];
  for (const item of fideicomisos) {
    if (!item.token) continue;
    const token = new Contract(item.token, TOKEN_ABI, provider);
    const balance = (await token.balanceOf(user.walletAddress)) as bigint;
    const frozen = Boolean(await token.isFrozen(user.walletAddress));
    tenencias.push({
      id: item.id,
      nombre: item.nombre,
      simbolo: item.simbolo,
      saldo: balance.toString(),
      congelado: frozen,
    });
  }
  return {
    email: user.email,
    nombre: user.kyc?.nombre ?? null,
    wallet: getAddress(user.walletAddress),
    identity: user.kyc?.identityAddress ?? null,
    tenencias,
  };
}

export async function recuperarWallet(email: string) {
  const user = await prisma.user.findUnique({ where: { email }, include: { kyc: true } });
  if (!user?.walletAddress || !user.walletKeyEnc) throw new Error("Esa cuenta no tiene una wallet de prueba para recuperar.");
  if (!user.kyc?.identityAddress) throw new Error("Ese inversor todavía no tiene identidad en la cadena.");

  const provider = providerOf();
  const anterior = getAddress(user.walletAddress);
  const identity = getAddress(user.kyc.identityAddress);
  const creada = Wallet.createRandom();
  const nueva = getAddress(creada.address);
  const hashes: string[] = [];

  const fondeo = await enviar(provider, DEPLOYER_KEY, (wallet, nonce) =>
    wallet.sendTransaction({ to: nueva, value: parseEther("1"), nonce })
  );
  hashes.push(fondeo);

  const plataforma = await asegurarLlave(provider, identity, decryptPrivateKey(user.walletKeyEnc), PLATFORM);
  if (plataforma) hashes.push(plataforma);
  const alta = await asegurarLlave(provider, identity, PLATFORM_KEY, nueva);
  if (alta) hashes.push(alta);

  const fideicomisos = await prisma.fideicomiso.findMany();
  for (const item of fideicomisos) {
    if (!item.token) continue;
    const tokenAddress = item.token;
    const token = new Contract(tokenAddress, TOKEN_ABI, provider);
    const registryAddress = getAddress((await token.identityRegistry()) as string);
    const registry = new Contract(registryAddress, REGISTRY_ABI, provider);
    const balance = (await token.balanceOf(anterior)) as bigint;
    if (balance > 0n) {
      const hash = await enviar(provider, STAFF_KEY, (wallet, nonce) =>
        new Contract(tokenAddress, TOKEN_ABI, wallet).recoveryAddress(anterior, nueva, identity, { nonce })
      );
      hashes.push(hash);
      continue;
    }
    if (!(await registry.contains(anterior))) continue;
    const country = Number(await registry.investorCountry(anterior));
    if (!(await registry.contains(nueva))) {
      const hash = await enviar(provider, STAFF_KEY, (wallet, nonce) =>
        new Contract(registryAddress, REGISTRY_ABI, wallet).registerIdentity(nueva, identity, country, { nonce })
      );
      hashes.push(hash);
    }
    if (await registry.contains(anterior)) {
      const hash = await enviar(provider, STAFF_KEY, (wallet, nonce) =>
        new Contract(registryAddress, REGISTRY_ABI, wallet).deleteIdentity(anterior, { nonce })
      );
      hashes.push(hash);
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { walletAddress: nueva, walletKeyEnc: encryptPrivateKey(creada.privateKey) },
  });

  return { walletAnterior: anterior, walletNueva: nueva, hashes };
}
