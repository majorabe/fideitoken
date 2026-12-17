/**
 * Despliega la suite T-REX y el emisor de KYC de la plataforma.
 * La clave que firma claims se genera aparte y no es la del deployer.
 */

import { AbiCoder, Contract, ContractFactory, Wallet, keccak256, getAddress } from "ethers";
import * as fs from "fs";
import * as path from "path";

interface ForgeArtifact {
  abi: ConstructorParameters<typeof Contract>[1];
  bytecode: { object: string };
}

export interface TrexDeployment {
  token: string;
  identityRegistry: string;
  trustedIssuersRegistry: string;
  idFactory: string;
  claimIssuer: string;
  platformKyc: string;
  kycDirectory: string;
  kycSigningKey: string;
}

const KYC_TOPIC = 1;
const SALT = "fidei-local";

function loadArtifact(fileName: string, contractName: string): ForgeArtifact {
  const artifactPath = path.join(__dirname, "..", "out", `${fileName}.sol`, `${contractName}.json`);
  if (!fs.existsSync(artifactPath)) {
    throw new Error(`No está el artefacto ${artifactPath}. Corré "forge build" en la raíz.`);
  }
  return JSON.parse(fs.readFileSync(artifactPath, "utf8")) as ForgeArtifact;
}

async function deploy(
  signer: Wallet,
  file: string,
  name: string,
  args: unknown[],
  nonce: number
): Promise<Contract> {
  const artifact = loadArtifact(file, name);
  const factory = new ContractFactory(artifact.abi, artifact.bytecode.object, signer);
  const deployed = await factory.deploy(...(args as []), { nonce });
  await deployed.waitForDeployment();
  const address = await deployed.getAddress();
  console.log(`   ${name}: ${address}`);
  return deployed as unknown as Contract;
}

function issuerKey(deployer: string): { address: string; privateKey: string } {
  const file = path.join(__dirname, "..", "secrets", "kyc-issuer.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });

  if (fs.existsSync(file)) {
    const saved = JSON.parse(fs.readFileSync(file, "utf8")) as { address: string; privateKey: string };
    if (getAddress(saved.address) === getAddress(deployer)) {
      throw new Error("secrets/kyc-issuer.json usa la clave del deployer. Borralo para generar otra.");
    }
    return saved;
  }

  const created = Wallet.createRandom();
  const saved = { address: created.address, privateKey: created.privateKey };
  fs.writeFileSync(file, JSON.stringify(saved, null, 2));
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* En algunos montajes de Windows el modo del archivo no se puede cambiar. */
  }
  return saved;
}

export async function deployTrex(signer: Wallet): Promise<TrexDeployment> {
  console.log("Desplegando suite T-REX y emisor de KYC...\n");
  const issuer = issuerKey(signer.address);
  if (getAddress(issuer.address) === getAddress(signer.address)) {
    throw new Error("La clave de firma del KYC no puede ser la del deployer.");
  }
  console.log(`   Clave de firma (no es el deployer): ${issuer.address}`);
  console.log("   Privada en secrets/kyc-issuer.json\n");

  console.log("Implementaciones...");
  let nonce = await signer.provider!.getTransactionCount(signer.address, "pending");
  const next = () => nonce++;

  const tokenImpl = await deploy(signer, "Token", "Token", [], next());
  const ctrImpl = await deploy(signer, "ClaimTopicsRegistry", "ClaimTopicsRegistry", [], next());
  const irImpl = await deploy(signer, "IdentityRegistry", "IdentityRegistry", [], next());
  const irsImpl = await deploy(signer, "IdentityRegistryStorage", "IdentityRegistryStorage", [], next());
  const tirImpl = await deploy(signer, "TrustedIssuersRegistry", "TrustedIssuersRegistry", [], next());
  const mcImpl = await deploy(signer, "ModularCompliance", "ModularCompliance", [], next());

  const authority = await deploy(signer, "TREXImplementationAuthority", "TREXImplementationAuthority", [
    true,
    "0x0000000000000000000000000000000000000000",
    "0x0000000000000000000000000000000000000000",
  ], next());
  const versionTx = await authority.addAndUseTREXVersion(
    { major: 4, minor: 1, patch: 3 },
    {
      tokenImplementation: await tokenImpl.getAddress(),
      ctrImplementation: await ctrImpl.getAddress(),
      irImplementation: await irImpl.getAddress(),
      irsImplementation: await irsImpl.getAddress(),
      tirImplementation: await tirImpl.getAddress(),
      mcImplementation: await mcImpl.getAddress(),
    },
    { nonce: next() }
  );
  await versionTx.wait();

  const identityImpl = await deploy(signer, "Identity", "Identity", [signer.address, true], next());
  const oidAuthority = await deploy(signer, "ImplementationAuthority", "ImplementationAuthority", [
    await identityImpl.getAddress(),
  ], next());
  const idFactory = await deploy(signer, "IdFactory", "IdFactory", [await oidAuthority.getAddress()], next());

  const trexFactory = await deploy(signer, "TREXFactory", "TREXFactory", [
    await authority.getAddress(),
    await idFactory.getAddress(),
  ], next());
  const linkTx = await authority.setTREXFactory(await trexFactory.getAddress(), { nonce: next() });
  await linkTx.wait();
  const allowTx = await idFactory.addTokenFactory(await trexFactory.getAddress(), { nonce: next() });
  await allowTx.wait();

  console.log("Emisor de la plataforma...");
  const claimIssuer = await deploy(signer, "ClaimIssuer", "ClaimIssuer", [signer.address], next());
  const purposeKey = keccak256(AbiCoder.defaultAbiCoder().encode(["address"], [issuer.address]));
  const addKeyTx = await claimIssuer.addKey(purposeKey, 3, 1, { nonce: next() });
  await addKeyTx.wait();

  const platformKyc = await deploy(signer, "PlatformKycProvider", "PlatformKycProvider", [
    await claimIssuer.getAddress(),
    issuer.address,
    KYC_TOPIC,
  ], next());
  const directory = await deploy(signer, "KycProviderDirectory", "KycProviderDirectory", [], next());
  const addProviderTx = await directory.addProvider(await platformKyc.getAddress(), { nonce: next() });
  await addProviderTx.wait();

  console.log("Suite del token...");
  const suiteTx = await trexFactory.deployTREXSuite(
    SALT,
    {
      owner: signer.address,
      name: "FideiToken",
      symbol: "FDT",
      decimals: 18,
      irs: "0x0000000000000000000000000000000000000000",
      ONCHAINID: "0x0000000000000000000000000000000000000000",
      irAgents: [signer.address],
      tokenAgents: [signer.address],
      complianceModules: [],
      complianceSettings: [],
    },
    {
      claimTopics: [KYC_TOPIC],
      issuers: [await claimIssuer.getAddress()],
      issuerClaims: [[KYC_TOPIC]],
    },
    { nonce: next() }
  );
  await suiteTx.wait();

  const tokenAddress = (await trexFactory.getToken(SALT)) as string;
  const tokenAbi = loadArtifact("Token", "Token").abi;
  const token = new Contract(tokenAddress, tokenAbi, signer);
  const identityRegistry = (await token.identityRegistry()) as string;
  const irAbi = loadArtifact("IdentityRegistry", "IdentityRegistry").abi;
  const ir = new Contract(identityRegistry, irAbi, signer);
  const trustedIssuersRegistry = (await ir.issuersRegistry()) as string;

  const unpauseTx = await token.unpause({ nonce: next() });
  await unpauseTx.wait();
  console.log(`   Token: ${tokenAddress}`);
  console.log(`   IdentityRegistry: ${identityRegistry}\n`);

  return {
    token: tokenAddress,
    identityRegistry,
    trustedIssuersRegistry,
    idFactory: await idFactory.getAddress(),
    claimIssuer: await claimIssuer.getAddress(),
    platformKyc: await platformKyc.getAddress(),
    kycDirectory: await directory.getAddress(),
    kycSigningKey: issuer.address,
  };
}
