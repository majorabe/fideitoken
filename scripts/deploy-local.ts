/**
 * @title Deploy Script for Local Anvil Testing
 * @dev Deploys all FideiToken contracts to Anvil local node
 *
 * Usage:
 * 1. Start Anvil: anvil --host 0.0.0.0
 * 2. Run deploy: npx ts-node scripts/deploy-local.ts
 * 3. Frontend connects to http://localhost:8545
 */

import { ethers } from "ethers";

// Local Anvil configuration
const ANVIL_RPC = "http://localhost:8545";
const ANVIL_CHAIN_ID = 31337;

// Get first Anvil account (default funded account)
const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb476c6b8d6c1f20ff7c8c6e01fb1";

interface DeploymentAddresses {
  mockUSDC: string;
  distributionManager: string;
  vestingScheduleManager: string;
  investmentClassRegistry: string;
}

async function deploy(): Promise<DeploymentAddresses> {
  console.log("🚀 Deploying FideiToken to Anvil...\n");

  // Connect to Anvil
  const provider = new ethers.providers.JsonRpcProvider(ANVIL_RPC);
  const signer = new ethers.Wallet(PRIVATE_KEY, provider);

  console.log(`📍 Connected to Anvil`);
  console.log(`💼 Deployer: ${signer.address}`);
  console.log(`💰 Balance: ${ethers.utils.formatEther(await signer.getBalance())} ETH\n`);

  // Deploy MockUSDC
  console.log("1️⃣  Deploying MockUSDC...");
  const MockUSDC = await ethers.getContractFactory("MockUSDC", signer);
  const mockUSDC = await MockUSDC.deploy();
  await mockUSDC.deployed();
  console.log(`   ✅ MockUSDC: ${mockUSDC.address}\n`);

  // Mint test USDC
  console.log("   Minting test USDC...");
  const mintTx = await mockUSDC.mint(
    signer.address,
    ethers.utils.parseUnits("1000000", 6) // 1 million USDC
  );
  await mintTx.wait();
  console.log(`   ✅ Minted 1,000,000 USDC to ${signer.address}\n`);

  // Deploy DistributionManager
  console.log("2️⃣  Deploying DistributionManager...");
  const DistributionManager = await ethers.getContractFactory(
    "DistributionManager",
    signer
  );
  const distributionManager = await DistributionManager.deploy();
  await distributionManager.deployed();
  console.log(`   ✅ DistributionManager: ${distributionManager.address}\n`);

  // Deploy VestingScheduleManager
  console.log("3️⃣  Deploying VestingScheduleManager...");
  const VestingScheduleManager = await ethers.getContractFactory(
    "VestingScheduleManager",
    signer
  );
  const vestingScheduleManager = await VestingScheduleManager.deploy();
  await vestingScheduleManager.deployed();
  console.log(`   ✅ VestingScheduleManager: ${vestingScheduleManager.address}\n`);

  // Deploy InvestmentClassRegistry
  console.log("4️⃣  Deploying InvestmentClassRegistry...");
  const InvestmentClassRegistry = await ethers.getContractFactory(
    "InvestmentClassRegistry",
    signer
  );
  const investmentClassRegistry = await InvestmentClassRegistry.deploy();
  await investmentClassRegistry.deployed();
  console.log(`   ✅ InvestmentClassRegistry: ${investmentClassRegistry.address}\n`);

  const addresses: DeploymentAddresses = {
    mockUSDC: mockUSDC.address,
    distributionManager: distributionManager.address,
    vestingScheduleManager: vestingScheduleManager.address,
    investmentClassRegistry: investmentClassRegistry.address,
  };

  // Save addresses to file
  const fs = require("fs");
  const path = require("path");

  const outputPath = path.join(
    __dirname,
    "../frontend/src/config/contracts.local.json"
  );
  const outputDir = path.dirname(outputPath);

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      {
        chainId: ANVIL_CHAIN_ID,
        rpc: ANVIL_RPC,
        deployer: signer.address,
        contracts: addresses,
        deployedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );

  console.log("📄 Deployment addresses saved to:\n");
  console.log(`   ${outputPath}\n`);

  console.log("✅ All contracts deployed successfully!\n");
  console.log("═══════════════════════════════════════════════════════════");
  console.log("📋 CONTRACT ADDRESSES:");
  console.log("═══════════════════════════════════════════════════════════");
  console.log(`MockUSDC:                ${mockUSDC.address}`);
  console.log(`DistributionManager:     ${distributionManager.address}`);
  console.log(`VestingScheduleManager:  ${vestingScheduleManager.address}`);
  console.log(`InvestmentClassRegistry: ${investmentClassRegistry.address}`);
  console.log("═══════════════════════════════════════════════════════════\n");

  console.log("🎯 NEXT STEPS:");
  console.log("1. Start Anvil in another terminal:");
  console.log("   $ anvil --host 0.0.0.0\n");
  console.log("2. Start the frontend:");
  console.log("   $ cd frontend && npm run dev\n");
  console.log("3. Open browser:");
  console.log("   $ http://localhost:3000\n");
  console.log("4. Connect MetaMask to:");
  console.log("   $ http://localhost:8545 (Anvil)\n");

  return addresses;
}

// Run deployment
deploy()
  .then(() => {
    console.log("✨ Deployment complete!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
