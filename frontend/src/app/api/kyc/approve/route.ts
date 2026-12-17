import { NextResponse } from "next/server";
import { Contract, JsonRpcProvider, Wallet, getAddress, isAddress, parseEther } from "ethers";
import * as fs from "fs";
import * as path from "path";
import { ARGENTINA, KYC_TOPIC, kycClaimData, signKycClaim } from "@/lib/kycClaim";

const ANVIL_DEPLOYER = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

interface LocalConfig {
  chainId: number;
  rpc: string;
  deployer: string;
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
  return JSON.parse(fs.readFileSync(file, "utf8")) as LocalConfig;
}

function readIssuerKey(expected: string): string {
  const file = path.join(process.cwd(), "..", "secrets", "kyc-issuer.json");
  if (!fs.existsSync(file)) {
    throw new Error("No está secrets/kyc-issuer.json. Volvé a desplegar.");
  }
  const saved = JSON.parse(fs.readFileSync(file, "utf8")) as { address: string; privateKey: string };
  if (getAddress(saved.address) !== getAddress(expected)) {
    throw new Error("La clave guardada no coincide con el emisor desplegado.");
  }
  if (getAddress(saved.address) === getAddress("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266")) {
    throw new Error("La clave de firma es la del deployer.");
  }
  return saved.privateKey;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { wallet?: string };
    if (!body.wallet || !isAddress(body.wallet)) {
      return NextResponse.json({ error: "Pasá una dirección de cartera." }, { status: 400 });
    }

    const config = readConfig();
    if (config.chainId !== 31337) {
      return NextResponse.json({ error: "Esta aprobación solo corre en Anvil." }, { status: 400 });
    }
    const { idFactory, identityRegistry, claimIssuer, kycSigningKey } = config.contracts;
    if (!idFactory || !identityRegistry || !claimIssuer || !kycSigningKey) {
      return NextResponse.json({ error: "El deploy no incluye la suite de identidad." }, { status: 400 });
    }

    const wallet = getAddress(body.wallet);
    const provider = new JsonRpcProvider(config.rpc.replace("localhost", "127.0.0.1"));
    const deployer = new Wallet(ANVIL_DEPLOYER, provider);
    const issuerKey = readIssuerKey(kycSigningKey);
    let nonce = await provider.getTransactionCount(deployer.address);

    if ((await provider.getBalance(wallet)) === 0n) {
      const fund = await deployer.sendTransaction({ to: wallet, value: parseEther("1"), nonce: nonce++ });
      await fund.wait();
    }

    const factory = new Contract(
      idFactory,
      ["function getIdentity(address) view returns (address)", "function createIdentity(address,string) returns (address)"],
      deployer
    );
    let identity = (await factory.getIdentity(wallet)) as string;
    if (identity === "0x0000000000000000000000000000000000000000") {
      const salt = `inv-${wallet.toLowerCase()}`;
      const created = await factory.createIdentity(wallet, salt, { nonce: nonce++ });
      const receipt = await created.wait();
      identity = (await factory.getIdentity(wallet)) as string;
      if (!identity || identity === "0x0000000000000000000000000000000000000000") {
        throw new Error(`No se pudo crear la identidad (${receipt?.hash ?? "sin recibo"}).`);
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
    if (!(await registry.contains(wallet))) {
      const registered = await registry.registerIdentity(wallet, identity, ARGENTINA, { nonce: nonce++ });
      await registered.wait();
    }

    const signature = await signKycClaim(issuerKey, identity);
    const verified = (await registry.isVerified(wallet)) as boolean;

    return NextResponse.json({
      wallet,
      identity,
      issuer: claimIssuer,
      topic: KYC_TOPIC.toString(),
      signature,
      data: kycClaimData(),
      verified,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo aprobar el KYC.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
