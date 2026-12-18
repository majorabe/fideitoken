/**
 * Reparto de MockUSDC según el saldo del token en el momento de crear la distribución.
 * La cuenta 1 deposita y crea. El inversor reclama con su wallet de prueba.
 */

import { Contract, ContractFactory, JsonRpcProvider, MaxUint256, Wallet, formatUnits, getAddress, parseUnits } from "ethers";
import * as fs from "fs";
import * as path from "path";
import { prisma } from "@/lib/prisma";
import { decryptPrivateKey } from "@/lib/devWallet";

const DEPLOYER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const STAFF_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const STAFF = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

const TOKEN_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
];

const USDC_ABI = [
  "function mint(address,uint256)",
  "function approve(address,uint256) returns (bool)",
  "function allowance(address,address) view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

const DISTRIBUTOR_ABI = [
  "function nextId() view returns (uint256)",
  "function distributions(uint256) view returns (address paymentToken, address securityToken, address registry, uint256 totalAmount, uint256 snapshotSupply, uint256 snapshotBlock, uint256 claimedAmount, bool exists)",
  "function claimable(uint256,address) view returns (uint256)",
  "function hasClaimed(uint256,address) view returns (bool)",
  "function snapshotOf(uint256,address) view returns (uint256)",
  "function create(address,address,uint256,address[]) returns (uint256)",
  "function claim(uint256)",
  "event Created(uint256 indexed id, address indexed securityToken, uint256 amount, uint256 snapshotBlock)",
  "event Claimed(uint256 indexed id, address indexed investor, uint256 amount)",
];

export type DistribucionVista = {
  id: string;
  token: string;
  fideicomisoId: string | null;
  nombre: string | null;
  simbolo: string | null;
  monto: string;
  reclamadoTotal: string;
  bloque: string;
  parte: string | null;
  yaReclamo: boolean;
};

type LocalConfig = {
  rpc: string;
  contracts: { mockUSDC?: string; distributor?: string };
};

function configPath() {
  return path.join(process.cwd(), "public", "config", "contracts.local.json");
}

function readConfig(): LocalConfig {
  return JSON.parse(fs.readFileSync(configPath(), "utf8")) as LocalConfig;
}

function providerOf() {
  return new JsonRpcProvider(readConfig().rpc.replace("localhost", "127.0.0.1"), 31337, {
    staticNetwork: true,
    cacheTimeout: -1,
  });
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

async function asegurarDistributor(provider: JsonRpcProvider) {
  const config = readConfig();
  if (config.contracts.distributor) return getAddress(config.contracts.distributor);
  const file = path.join(process.cwd(), "..", "out", "Distributor.sol", "Distributor.json");
  if (!fs.existsSync(file)) throw new Error("Falta el artefacto Distributor. Corré forge build.");
  const built = JSON.parse(fs.readFileSync(file, "utf8")) as { abi: string; bytecode: { object: string } };
  const deployer = new Wallet(DEPLOYER_KEY, provider);
  const nonce = await provider.getTransactionCount(deployer.address, "pending");
  const factory = new ContractFactory(built.abi, built.bytecode.object, deployer);
  const deployed = await factory.deploy(STAFF, { nonce });
  await deployed.waitForDeployment();
  const address = getAddress(await deployed.getAddress());
  const saved = JSON.parse(fs.readFileSync(configPath(), "utf8")) as LocalConfig & Record<string, unknown>;
  saved.contracts.distributor = address;
  fs.writeFileSync(configPath(), JSON.stringify(saved, null, 2));
  return address;
}

async function tenedores(provider: JsonRpcProvider, tokenAddress: string) {
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const events = await token.queryFilter(token.filters.Transfer(), 0);
  const wallets = new Set<string>();
  for (const event of events) {
    if (!("args" in event)) continue;
    wallets.add(getAddress(String(event.args.to)));
  }
  const holders: string[] = [];
  for (const wallet of wallets) {
    const balance = (await token.balanceOf(wallet)) as bigint;
    if (balance > 0n) holders.push(wallet);
  }
  return holders;
}

export async function crearDistribucion(tokenAddress: string, monto: string) {
  const provider = providerOf();
  const config = readConfig();
  if (!config.contracts.mockUSDC) throw new Error("El deploy local no tiene MockUSDC.");
  const usdcRead = new Contract(getAddress(config.contracts.mockUSDC), USDC_ABI, provider);
  const usdcDecimals = Number(await usdcRead.decimals());
  const amount = parseUnits(monto, usdcDecimals);
  if (amount <= 0n) throw new Error("El monto tiene que ser mayor a cero.");
  const holders = await tenedores(provider, tokenAddress);
  if (holders.length === 0) throw new Error("Este fideicomiso no tiene tenedores con saldo.");

  const distributor = await asegurarDistributor(provider);
  const usdcAddress = getAddress(config.contracts.mockUSDC);
  await enviar(provider, DEPLOYER_KEY, (wallet, nonce) =>
    new Contract(usdcAddress, USDC_ABI, wallet).mint(STAFF, amount, { nonce })
  );
  const usdc = new Contract(usdcAddress, USDC_ABI, provider);
  const allowance = (await usdc.allowance(STAFF, distributor)) as bigint;
  if (allowance < amount) {
    await enviar(provider, STAFF_KEY, (wallet, nonce) =>
      new Contract(usdcAddress, USDC_ABI, wallet).approve(distributor, MaxUint256, { nonce })
    );
  }
  const hash = await enviar(provider, STAFF_KEY, (wallet, nonce) =>
    new Contract(distributor, DISTRIBUTOR_ABI, wallet).create(usdcAddress, getAddress(tokenAddress), amount, holders, { nonce })
  );
  const nextId = (await new Contract(distributor, DISTRIBUTOR_ABI, provider).nextId()) as bigint;
  return { hash, id: (nextId - 1n).toString(), monto: formatUnits(amount, usdcDecimals), tenedores: holders };
}

export async function listarDistribuciones(tokenAddress?: string, wallet?: string): Promise<DistribucionVista[]> {
  const provider = providerOf();
  const config = readConfig();
  if (!config.contracts.distributor) return [];
  const distributor = new Contract(config.contracts.distributor, DISTRIBUTOR_ABI, provider);
  const nextId = (await distributor.nextId()) as bigint;
  const fideicomisos = await prisma.fideicomiso.findMany();
  const porToken = new Map(
    fideicomisos.flatMap((item) => (item.token ? [[item.token.toLowerCase(), item] as const] : []))
  );
  const filtro = tokenAddress ? getAddress(tokenAddress).toLowerCase() : null;
  const inversor = wallet ? getAddress(wallet) : null;
  const filas: DistribucionVista[] = [];

  for (let id = 1n; id < nextId; id++) {
    const dist = await distributor.distributions(id);
    if (!dist.exists) continue;
    const token = getAddress(dist.securityToken);
    if (filtro && token.toLowerCase() !== filtro) continue;
    const fideicomiso = porToken.get(token.toLowerCase());
    const yaReclamo = inversor ? Boolean(await distributor.hasClaimed(id, inversor)) : false;
    const pendiente = inversor ? ((await distributor.claimable(id, inversor)) as bigint) : null;
    if (inversor && pendiente === 0n && !yaReclamo) continue;
    const pago = getAddress(dist.paymentToken as string);
    const decimalesPago = Number(await new Contract(pago, USDC_ABI, provider).decimals());
    let parte = pendiente;
    if (inversor && yaReclamo) {
      const saldo = (await distributor.snapshotOf(id, inversor)) as bigint;
      const supply = dist.snapshotSupply as bigint;
      parte = supply === 0n ? 0n : ((dist.totalAmount as bigint) * saldo) / supply;
    }
    filas.push({
      id: id.toString(),
      token,
      fideicomisoId: fideicomiso?.id ?? null,
      nombre: fideicomiso?.nombre ?? null,
      simbolo: fideicomiso?.simbolo ?? null,
      monto: formatUnits(dist.totalAmount as bigint, decimalesPago),
      reclamadoTotal: formatUnits(dist.claimedAmount as bigint, decimalesPago),
      bloque: (dist.snapshotBlock as bigint).toString(),
      parte: parte === null ? null : formatUnits(parte, decimalesPago),
      yaReclamo,
    });
  }
  return filas.reverse();
}

export async function reclamarDistribucion(email: string, id: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.walletKeyEnc) throw new Error("Esta cuenta no tiene wallet de prueba.");
  const provider = providerOf();
  const config = readConfig();
  if (!config.contracts.distributor) throw new Error("Todavía no hay un contrato de reparto.");
  const investor = new Wallet(decryptPrivateKey(user.walletKeyEnc), provider);
  const distributor = new Contract(config.contracts.distributor, DISTRIBUTOR_ABI, investor);
  const claimable = (await distributor.claimable(BigInt(id), investor.address)) as bigint;
  if (claimable === 0n) throw new Error("No hay nada para reclamar en esa distribución.");
  const dist = await distributor.distributions(BigInt(id));
  const decimalesPago = Number(
    await new Contract(getAddress(dist.paymentToken as string), USDC_ABI, provider).decimals()
  );
  const hash = await enviar(provider, decryptPrivateKey(user.walletKeyEnc), (wallet, nonce) =>
    new Contract(config.contracts.distributor as string, DISTRIBUTOR_ABI, wallet).claim(BigInt(id), { nonce })
  );
  return { hash, monto: formatUnits(claimable, decimalesPago) };
}
