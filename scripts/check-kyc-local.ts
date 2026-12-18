/**
 * Comprueba en Anvil que sin claim no hay mint, y con el claim de la plataforma sí.
 * No forma parte del deploy. Se puede borrar.
 */
import { AbiCoder, Contract, JsonRpcProvider, Wallet, getBytes, keccak256, parseEther, parseUnits } from "ethers";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const config = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../frontend/public/config/contracts.local.json"), "utf8")
  );
  const issuerFile = JSON.parse(fs.readFileSync(path.join(__dirname, "../secrets/kyc-issuer.json"), "utf8"));
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");
  const deployer = new Wallet(
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
    provider
  );
  const investor = Wallet.createRandom().connect(provider);
  let nonce = await provider.getTransactionCount(deployer.address);
  await (await deployer.sendTransaction({ to: investor.address, value: parseEther("1"), nonce: nonce++ })).wait();

  const factory = new Contract(
    config.contracts.idFactory,
    ["function createIdentity(address,string) returns (address)", "function getIdentity(address) view returns (address)"],
    deployer
  );
  await (await factory.createIdentity(investor.address, `chk-${investor.address.slice(2, 10)}`, { nonce: nonce++ })).wait();
  const identity = await factory.getIdentity(investor.address);

  const registry = new Contract(
    config.contracts.identityRegistry,
    [
      "function registerIdentity(address,address,uint16)",
      "function isVerified(address) view returns (bool)",
    ],
    deployer
  );
  await (await registry.registerIdentity(investor.address, identity, 32, { nonce: nonce++ })).wait();
  const before = await registry.isVerified(investor.address);

  const token = new Contract(
    config.contracts.token,
    [
      "function mint(address,uint256)",
      "function balanceOf(address) view returns (uint256)",
      "function decimals() view returns (uint8)",
    ],
    deployer
  );
  const decimals = Number(await token.decimals());
  const uno = parseUnits("1", decimals);
  const diez = parseUnits("10", decimals);
  let mintBlocked = false;
  try {
    await (await token.mint(investor.address, uno, { nonce })).wait();
    nonce += 1;
  } catch {
    mintBlocked = true;
  }

  const data = AbiCoder.defaultAbiCoder().encode(["string"], ["KYC aprobado por la plataforma"]);
  const hash = keccak256(
    AbiCoder.defaultAbiCoder().encode(["address", "uint256", "bytes"], [identity, 1, data])
  );
  const signature = await new Wallet(issuerFile.privateKey).signMessage(getBytes(hash));
  const claimIssuer = new Contract(
    config.contracts.claimIssuer,
    ["function isClaimValid(address,uint256,bytes,bytes) view returns (bool)"],
    provider
  );
  console.log("isClaimValid", await claimIssuer.isClaimValid(identity, 1, signature, data));
  const payload = new Contract(identity, [
    "function addClaim(uint256,uint256,address,bytes,bytes,string) returns (bytes32)",
  ]).interface.encodeFunctionData("addClaim", [1, 1, config.contracts.claimIssuer, signature, data, ""]);
  try {
    await provider.call({ to: identity, from: identity, data: payload });
    console.log("addClaim simulado: ok");
  } catch (error) {
    console.log("addClaim simulado:", error instanceof Error ? error.message : error);
  }
  const oid = new Contract(
    identity,
    ["function addClaim(uint256,uint256,address,bytes,bytes,string) returns (bytes32)"],
    investor
  );
  const receipt = await (
    await oid.addClaim(1, 1, config.contracts.claimIssuer, signature, data, "")
  ).wait();
  console.log("addClaim", receipt?.status);

  const after = await registry.isVerified(investor.address);
  console.log("antes", before, "bloqueado", mintBlocked, "despues", after);
  if (!after) {
    throw new Error("el claim no quedó verificado");
  }
  await (await token.mint(investor.address, diez, { nonce: nonce++ })).wait();
  const balance = await token.balanceOf(investor.address);

  if (issuerFile.address.toLowerCase() === deployer.address.toLowerCase()) {
    throw new Error("la clave de firma es el deployer");
  }
  if (before !== false || mintBlocked !== true || after !== true || balance !== diez) {
    throw new Error(`antes=${before} bloqueado=${mintBlocked} despues=${after} saldo=${balance}`);
  }
  console.log("KYC ok. Sin claim el mint se rechaza. Con el claim de la plataforma el saldo es 10 tokens.");
  console.log(`Firma: ${issuerFile.address}`);
  console.log(`Deployer: ${deployer.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
