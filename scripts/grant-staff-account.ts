/**
 * Da a la cuenta 1 de Anvil el rol de admin de la plataforma y el de agente
 * del token y del Identity Registry. Esa es la cartera con la que firma la admin.
 *
 * Uso, con Anvil y el deploy local ya hechos:
 *   npx ts-node scripts/grant-staff-account.ts
 */

import { Contract, JsonRpcProvider, Wallet } from "ethers";
import * as fs from "fs";
import * as path from "path";

const ANVIL_RPC = "http://127.0.0.1:8545";
const DEPLOYER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
export const STAFF_ACCOUNT = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

export async function grantStaffRoles(addresses: {
  accessControl: string;
  token: string;
  identityRegistry: string;
}) {
  const provider = new JsonRpcProvider(ANVIL_RPC);
  const signer = new Wallet(DEPLOYER_KEY, provider);
  let nonce = await provider.getTransactionCount(signer.address, "pending");

  const access = new Contract(
    addresses.accessControl,
    [
      "function ADMIN_ROLE() view returns (bytes32)",
      "function hasRole(bytes32,address) view returns (bool)",
      "function grantAdminRole(address,string)",
    ],
    signer
  );
  const adminRole = (await access.ADMIN_ROLE()) as string;
  if (!(await access.hasRole(adminRole, STAFF_ACCOUNT))) {
    const tx = await access.grantAdminRole(STAFF_ACCOUNT, "cuenta 1 de Anvil", { nonce });
    await tx.wait();
    nonce += 1;
    console.log(`   ADMIN_ROLE otorgado a ${STAFF_ACCOUNT}`);
  } else {
    console.log(`   ${STAFF_ACCOUNT} ya tiene ADMIN_ROLE`);
  }

  const agentAbi = ["function isAgent(address) view returns (bool)", "function addAgent(address)"];
  for (const [label, address] of [
    ["Token", addresses.token],
    ["Identity Registry", addresses.identityRegistry],
  ] as const) {
    const contract = new Contract(address, agentAbi, signer);
    if (await contract.isAgent(STAFF_ACCOUNT)) {
      console.log(`   ${label}: ya es agente`);
      continue;
    }
    const tx = await contract.addAgent(STAFF_ACCOUNT, { nonce });
    await tx.wait();
    nonce += 1;
    console.log(`   ${label}: agente agregado`);
  }
}

async function main() {
  const file = path.join(__dirname, "../frontend/public/config/contracts.local.json");
  const saved = JSON.parse(fs.readFileSync(file, "utf8")) as {
    contracts: { accessControl: string; token: string; identityRegistry: string };
  };
  console.log("Otorgando rol de admin y agente a la cuenta 1...\n");
  await grantStaffRoles(saved.contracts);
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error: unknown) => {
      console.error(error);
      process.exit(1);
    });
}
