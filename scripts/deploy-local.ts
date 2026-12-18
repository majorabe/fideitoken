/**
 * @title Deploy Script for Local Anvil Testing
 * @dev Deploys FideiToken contracts with AccessControl to a local Anvil node.
 *
 * Usage:
 * 1. Start Anvil: anvil --host 0.0.0.0
 * 2. Run deploy: npx ts-node scripts/deploy-local.ts
 * 3. Frontend connects to http://localhost:8545
 */

import { Contract, ContractFactory, JsonRpcProvider, Wallet, formatEther, parseUnits } from "ethers";
import * as fs from "fs";
import * as path from "path";
import { deployTrex, TrexDeployment } from "./deploy-trex";
import { grantStaffRoles } from "./grant-staff-account";

const ANVIL_RPC = "http://127.0.0.1:8545";
const ANVIL_CHAIN_ID = 31337;

// Cuenta #0 de Anvil. Solo para desarrollo local.
const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

interface DeploymentAddresses extends TrexDeployment {
  accessControl: string;
  mockUSDC: string;
  distributionManager: string;
  vestingScheduleManager: string;
  investmentClassRegistry: string;
}

interface ForgeArtifact {
  abi: ConstructorParameters<typeof Contract>[1];
  bytecode: { object: string };
}

type AppContract = "accessControl" | "mockUSDC" | "distributionManager" | "vestingScheduleManager" | "investmentClassRegistry";

const CONTRACTS: Array<{ file: string; name: AppContract; requiresArg?: boolean }> = [
  { file: "AccessControl", name: "accessControl", requiresArg: true },
  { file: "MockUSDC", name: "mockUSDC" },
  { file: "DistributionManager", name: "distributionManager" },
  { file: "VestingSchedule", name: "vestingScheduleManager" },
  { file: "InvestmentClass", name: "investmentClassRegistry" },
];

const CONTRACT_NAMES: Record<AppContract, string> = {
  accessControl: "FideiTokenAccessControl",
  mockUSDC: "MockUSDC",
  distributionManager: "DistributionManager",
  vestingScheduleManager: "VestingScheduleManager",
  investmentClassRegistry: "InvestmentClassRegistry",
};

function loadArtifact(fileName: string, contractName: string): ForgeArtifact {
  const artifactPath = path.join(__dirname, "..", "out", `${fileName}.sol`, `${contractName}.json`);
  if (!fs.existsSync(artifactPath)) {
    throw new Error(`No está el artefacto ${artifactPath}. Corré "forge build" en la raíz.`);
  }
  return JSON.parse(fs.readFileSync(artifactPath, "utf8")) as ForgeArtifact;
}

async function deploy(): Promise<DeploymentAddresses> {
  console.log("Desplegando FideiToken con AccessControl en Anvil...\n");

  const provider = new JsonRpcProvider(ANVIL_RPC);
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== ANVIL_CHAIN_ID) {
    throw new Error(`Chain ID ${network.chainId}. Se esperaba ${ANVIL_CHAIN_ID}. ¿Anvil está corriendo?`);
  }

  const signer = new Wallet(PRIVATE_KEY, provider);
  const balance = await provider.getBalance(signer.address);

  console.log("Conectado a Anvil");
  console.log(`Deployer: ${signer.address}`);
  console.log(`Balance: ${formatEther(balance)} ETH\n`);

  const addresses = {} as DeploymentAddresses;
  let nonce = await provider.getTransactionCount(signer.address);

  for (const contract of CONTRACTS) {
    const contractName = CONTRACT_NAMES[contract.name];
    console.log(`Desplegando ${contractName}...`);
    const artifact = loadArtifact(contract.file, contractName);
    const factory = new ContractFactory(artifact.abi, artifact.bytecode.object, signer);
    
    let deployed;
    if (contract.requiresArg) {
      // AccessControl needs initialAdmin argument
      deployed = await factory.deploy(signer.address, { nonce });
    } else {
      deployed = await factory.deploy({ nonce });
    }
    
    await deployed.waitForDeployment();
    nonce += 1;
    addresses[contract.name] = await deployed.getAddress();
    console.log(`   ${contractName}: ${addresses[contract.name]}\n`);
  }

  console.log("Minteando 1.000.000 USDC de prueba...");
  const usdcArtifact = loadArtifact("MockUSDC", "MockUSDC");
  const usdc = new Contract(addresses.mockUSDC, usdcArtifact.abi, signer);
  const usdcDecimals = Number(await usdc.decimals());
  const mintTx = await usdc.mint(signer.address, parseUnits("1000000", usdcDecimals), { nonce });
  await mintTx.wait();
  console.log(`   Mint listo para ${signer.address}\n`);

  const trex = await deployTrex(new Wallet(PRIVATE_KEY, provider));
  Object.assign(addresses, trex);

  console.log("Rol de la cuenta 1 (admin que firma con MetaMask)...");
  await grantStaffRoles({
    accessControl: addresses.accessControl,
    token: addresses.token,
    identityRegistry: addresses.identityRegistry,
  });
  console.log("");

  const output = {
    chainId: ANVIL_CHAIN_ID,
    rpc: "http://localhost:8545",
    deployer: signer.address,
    contracts: addresses,
    deployedAt: new Date().toISOString(),
  };

  const outputPath = path.join(__dirname, "../frontend/public/config/contracts.local.json");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

  console.log("Direcciones guardadas en:");
  console.log(`   ${outputPath}\n`);
  console.log("Contratos:");
  console.log(`AccessControl:           ${addresses.accessControl}`);
  console.log(`MockUSDC:                ${addresses.mockUSDC}`);
  console.log(`DistributionManager:     ${addresses.distributionManager}`);
  console.log(`VestingScheduleManager:  ${addresses.vestingScheduleManager}`);
  console.log(`InvestmentClassRegistry: ${addresses.investmentClassRegistry}`);
  console.log(`Token:                   ${addresses.token}`);
  console.log(`IdentityRegistry:        ${addresses.identityRegistry}`);
  console.log(`ClaimIssuer:             ${addresses.claimIssuer}`);
  console.log(`Clave de firma KYC:      ${addresses.kycSigningKey}\n`);
  console.log("Próximos pasos:");
  console.log("1. cd frontend && npm install");
  console.log("2. npm run dev");
  console.log("3. Abre http://localhost:3000 en MetaMask conectado a Anvil\n");

  return addresses;
}

deploy()
  .then(() => {
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error("Deploy falló:", error);
    process.exit(1);
  });
