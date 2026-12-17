/**
 * Sello de KYC en Anvil.
 * La plataforma crea la identidad y firma el claim.
 * La wallet de prueba del inversor confirma addClaim. Solo desarrollo.
 */

import { AbiCoder, Contract, JsonRpcProvider, Wallet, getAddress, keccak256, parseEther } from "ethers";
import * as fs from "fs";
import * as path from "path";
import { KYC_TOPIC, kycClaimData, signKycClaim } from "@/lib/kycClaim";
import { prisma } from "@/lib/prisma";
import { decryptPrivateKey } from "@/lib/devWallet";

const PLATFORM = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";

const ANVIL_DEPLOYER = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

interface LocalConfig {
  chainId: number;
  rpc: string;
  contracts: {
    idFactory?: string;
    identityRegistry?: string;
    claimIssuer?: string;
    kycSigningKey?: string;
  };
}

function readConfig(): LocalConfig {
  const file = path.join(process.cwd(), "public", "config", "contracts.local.json");
  if (!fs.existsSync(file)) {
    throw new Error("No está el deploy local. Corré npx ts-node scripts/deploy-local.ts");
  }
  const config = JSON.parse(fs.readFileSync(file, "utf8")) as LocalConfig;
  if (config.chainId !== 31337) throw new Error("El sello solo corre en Anvil.");
  return config;
}

function readIssuerKey(expected: string): string {
  const file = path.join(process.cwd(), "..", "secrets", "kyc-issuer.json");
  if (!fs.existsSync(file)) throw new Error("No está secrets/kyc-issuer.json. Volvé a desplegar.");
  const saved = JSON.parse(fs.readFileSync(file, "utf8")) as { address: string; privateKey: string };
  if (getAddress(saved.address) !== getAddress(expected)) {
    throw new Error("La clave guardada no coincide con el emisor desplegado.");
  }
  if (getAddress(saved.address) === getAddress("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266")) {
    throw new Error("La clave de firma es la del deployer.");
  }
  return saved.privateKey;
}

function suite() {
  const config = readConfig();
  const { idFactory, identityRegistry, claimIssuer, kycSigningKey } = config.contracts;
  if (!idFactory || !identityRegistry || !claimIssuer || !kycSigningKey) {
    throw new Error("El deploy no incluye la suite de identidad.");
  }
  const provider = new JsonRpcProvider(config.rpc.replace("localhost", "127.0.0.1"));
  return { provider, idFactory, identityRegistry, claimIssuer, issuerKey: readIssuerKey(kycSigningKey) };
}

export async function prepararSello(wallet: string, country: number) {
  const { provider, idFactory, identityRegistry, claimIssuer, issuerKey } = suite();
  const address = getAddress(wallet);
  const deployer = new Wallet(ANVIL_DEPLOYER, provider);
  let nonce = await provider.getTransactionCount(deployer.address, "pending");
  let identityTx: string | null = null;
  let registerTx: string | null = null;

  if ((await provider.getBalance(address)) === 0n) {
    const fund = await deployer.sendTransaction({ to: address, value: parseEther("1"), nonce });
    await fund.wait();
    nonce += 1;
  }

  const factory = new Contract(
    idFactory,
    [
      "function getIdentity(address) view returns (address)",
      "function createIdentity(address,string) returns (address)",
    ],
    deployer
  );
  let identity = (await factory.getIdentity(address)) as string;
  if (identity === "0x0000000000000000000000000000000000000000") {
    const created = await factory.createIdentity(address, `inv-${address.toLowerCase()}`, { nonce });
    const receipt = await created.wait();
    nonce += 1;
    identityTx = receipt?.hash ?? created.hash;
    identity = (await factory.getIdentity(address)) as string;
    if (!identity || identity === "0x0000000000000000000000000000000000000000") {
      throw new Error("No se pudo crear la identidad.");
    }
  }

  const registry = new Contract(
    identityRegistry,
    [
      "function contains(address) view returns (bool)",
      "function registerIdentity(address,address,uint16)",
      "function isVerified(address) view returns (bool)",
    ],
    deployer
  );
  if (!(await registry.contains(address))) {
    const registered = await registry.registerIdentity(address, identity, country, { nonce });
    const receipt = await registered.wait();
    registerTx = receipt?.hash ?? registered.hash;
  }

  await agregarLlavePlataforma(provider, address, identity);

  return {
    identity,
    issuer: claimIssuer,
    signature: await signKycClaim(issuerKey, identity),
    data: kycClaimData(),
    identityTx,
    registerTx,
    verified: (await registry.isVerified(address)) as boolean,
  };
}

async function agregarLlavePlataforma(provider: JsonRpcProvider, wallet: string, identity: string) {
  const users = await prisma.user.findMany({ where: { walletAddress: { not: null } } });
  const user = users.find((item) => item.walletAddress && getAddress(item.walletAddress) === wallet);
  if (!user?.walletKeyEnc) return;
  const key = keccak256(AbiCoder.defaultAbiCoder().encode(["address"], [PLATFORM]));
  const contract = new Contract(
    identity,
    ["function keyHasPurpose(bytes32,uint256) view returns (bool)", "function addKey(bytes32,uint256,uint256) returns (bool)"],
    provider
  );
  if (await contract.keyHasPurpose(key, 1)) return;
  const investor = new Wallet(decryptPrivateKey(user.walletKeyEnc), provider);
  const nonce = await provider.getTransactionCount(investor.address, "pending");
  const tx = await new Contract(identity, ["function addKey(bytes32,uint256,uint256) returns (bool)"], investor).addKey(key, 1, 1, { nonce });
  await tx.wait();
}

export async function confirmarSello(privateKey: string, identity: string) {
  const { provider, identityRegistry, claimIssuer, issuerKey } = suite();
  const investor = new Wallet(privateKey, provider);
  const registry = new Contract(
    identityRegistry,
    ["function isVerified(address) view returns (bool)"],
    provider
  );
  if ((await registry.isVerified(investor.address)) as boolean) {
    return { hash: null as string | null, verified: true };
  }

  const signature = await signKycClaim(issuerKey, identity);
  const nonce = await provider.getTransactionCount(investor.address, "pending");
  const contract = new Contract(
    identity,
    ["function addClaim(uint256,uint256,address,bytes,bytes,string) returns (bytes32)"],
    investor
  );
  const tx = await contract.addClaim(KYC_TOPIC, 1, claimIssuer, signature, kycClaimData(), "", { nonce });
  const receipt = await tx.wait();
  return {
    hash: receipt?.hash ?? tx.hash,
    verified: (await registry.isVerified(investor.address)) as boolean,
  };
}
