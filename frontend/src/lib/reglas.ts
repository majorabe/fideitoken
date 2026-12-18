/**
 * Reglas de compliance de cada fideicomiso.
 * CountryAllow y MaxBalance son los módulos oficiales de T-REX.
 * MaxHolders es el tope de inversores, porque el paquete 4.1.3 no lo publica.
 * La factory y el compliance los firma la cuenta dueña del despliegue.
 * El mint lo firma la cuenta 1, que es agente del token.
 */

import { Contract, ContractFactory, JsonRpcProvider, Wallet, getAddress, parseUnits } from "ethers";
import { formatTokenAmount } from "@/utils/formatting";
import * as fs from "fs";
import * as path from "path";
import { prisma } from "@/lib/prisma";
import { decryptPrivateKey } from "@/lib/devWallet";

const DEPLOYER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const STAFF_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const ZERO = "0x0000000000000000000000000000000000000000";
const PAISES = [32, 858, 152, 724];
const MAX_HOLDERS = 50n;

const TOKEN_ABI = [
  "function compliance() view returns (address)",
  "function identityRegistry() view returns (address)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function paused() view returns (bool)",
  "function mint(address,uint256)",
  "function transfer(address,uint256)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
];

const COMPLIANCE_ABI = [
  "function getModules() view returns (address[])",
  "function isModuleBound(address) view returns (bool)",
  "function addModule(address)",
  "function callModuleFunction(bytes,address)",
  "function canTransfer(address,address,uint256) view returns (bool)",
  "function owner() view returns (address)",
];

const REGISTRY_ABI = ["function isVerified(address) view returns (bool)", "function identity(address) view returns (address)", "function investorCountry(address) view returns (uint16)"];

const MODULE_ABI = [
  "function initialize()",
  "function name() view returns (string)",
  "function moduleCheck(address,address,uint256,address) view returns (bool)",
  "function isCountryAllowed(address,uint16) view returns (bool)",
  "function batchAllowCountries(uint16[])",
  "function setMaxBalance(uint256)",
  "function setMaxHolders(uint256)",
  "function getMaxHoldersLimit(address) view returns (uint256)",
  "function presetCompleted(address)",
  "function batchPreSetModuleState(address,address[],uint256[])",
  "event MaxBalanceSet(address indexed _compliance, uint256 indexed _maxBalance)",
];

const NOMBRES_PAIS: Record<number, string> = {
  32: "Argentina",
  858: "Uruguay",
  152: "Chile",
  724: "España",
};

export type OpcionesReglas = {
  paises?: number[];
  saldoMaximo?: string;
  topeInversores?: number;
};

type Modulos = { countryAllow: string; maxBalance: string; maxHolders: string };

export type ReglaVista = {
  compliance: string;
  activas: boolean;
  paises: string;
  saldoMaximo: string;
  topeInversores: string;
};

export type Comprobacion = {
  permitido: boolean;
  motivo: string | null;
  verificado: boolean;
};

export type Movimiento = {
  hash: string;
  desde: string;
  hacia: string;
  cantidad: string;
};

function configPath() {
  return path.join(process.cwd(), "public", "config", "contracts.local.json");
}

function readConfig() {
  const config = JSON.parse(fs.readFileSync(configPath(), "utf8")) as {
    rpc: string;
    contracts: Record<string, string>;
    complianceModules?: Modulos;
  };
  return config;
}

function saveModules(modules: Modulos) {
  const config = readConfig();
  config.complianceModules = modules;
  fs.writeFileSync(configPath(), JSON.stringify(config, null, 2));
}

function providerOf() {
  return new JsonRpcProvider(readConfig().rpc.replace("localhost", "127.0.0.1"), 31337, { staticNetwork: true, cacheTimeout: -1 });
}

function artifact(name: string) {
  const file = path.join(process.cwd(), "..", "out", `${name}.sol`, `${name}.json`);
  if (!fs.existsSync(file)) throw new Error(`Falta el artefacto ${name}. Corré forge build.`);
  return JSON.parse(fs.readFileSync(file, "utf8")) as { abi: string; bytecode: { object: string } };
}

async function enviar(provider: JsonRpcProvider, send: (wallet: Wallet, nonce: number) => Promise<{ wait: () => Promise<unknown> }>) {
  const wallet = new Wallet(DEPLOYER_KEY, provider);
  const nonce = await provider.getTransactionCount(wallet.address, "pending");
  const tx = await send(wallet, nonce);
  await tx.wait();
}

async function deployModule(provider: JsonRpcProvider, name: string) {
  const built = artifact(name);
  const deployer = new Wallet(DEPLOYER_KEY, provider);
  const nonce = await provider.getTransactionCount(deployer.address, "pending");
  const factory = new ContractFactory(built.abi, built.bytecode.object, deployer);
  const deployed = await factory.deploy({ nonce });
  await deployed.waitForDeployment();
  const address = await deployed.getAddress();
  await enviar(provider, (wallet, nextNonce) => new Contract(address, MODULE_ABI, wallet).initialize({ nonce: nextNonce }));
  return address;
}

async function asegurarModulos(provider: JsonRpcProvider) {
  const saved = readConfig().complianceModules;
  if (saved?.countryAllow && saved.maxBalance && saved.maxHolders) return saved;
  const modules = {
    countryAllow: await deployModule(provider, "CountryAllowModule"),
    maxBalance: await deployModule(provider, "MaxBalanceModule"),
    maxHolders: await deployModule(provider, "MaxHoldersModule"),
  };
  saveModules(modules);
  return modules;
}

function motivoDe(nombre: string) {
  if (nombre === "CountryAllowModule") return "El país del destino no está permitido.";
  if (nombre === "MaxBalanceModule") return "La transferencia supera el saldo máximo por inversor.";
  if (nombre === "MaxHoldersModule") return "El fideicomiso llegó al tope de inversores.";
  return `La regla ${nombre} rechazó la transferencia.`;
}

export async function activarReglas(tokenAddress: string, opciones: OpcionesReglas = {}) {
  const provider = providerOf();
  const modules = await asegurarModulos(provider);
  const paises = opciones.paises?.length ? opciones.paises : PAISES;
  const topeInversores = opciones.topeInversores ? BigInt(opciones.topeInversores) : MAX_HOLDERS;
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const decimals = Number(await token.decimals());
  const saldoMaximo = parseUnits(opciones.saldoMaximo || "1000", decimals);
  const complianceAddress = getAddress((await token.compliance()) as string);
  const compliance = new Contract(complianceAddress, COMPLIANCE_ABI, provider);
  const registry = new Contract(await token.identityRegistry(), REGISTRY_ABI, provider);

  if (!(await compliance.isModuleBound(modules.maxBalance))) {
    const supply = (await token.totalSupply()) as bigint;
    if (supply > 0n) {
      const events = await token.queryFilter(token.filters.Transfer(), 0);
      const wallets = new Set<string>();
      for (const event of events) {
        if ("args" in event && event.args.to) wallets.add(getAddress(String(event.args.to)));
      }
      const ids: string[] = [];
      const balances: bigint[] = [];
      for (const wallet of wallets) {
        const balance = (await token.balanceOf(wallet)) as bigint;
        if (balance === 0n) continue;
        const identity = getAddress((await registry.identity(wallet)) as string);
        if (identity === ZERO) continue;
        ids.push(identity);
        balances.push(balance);
      }
      if (ids.length > 0) {
        await enviar(provider, (wallet, nonce) =>
          new Contract(modules.maxBalance, MODULE_ABI, wallet).batchPreSetModuleState(complianceAddress, ids, balances, { nonce })
        );
      }
      await enviar(provider, (wallet, nonce) =>
        new Contract(modules.maxBalance, MODULE_ABI, wallet).presetCompleted(complianceAddress, { nonce })
      );
    }
    await enviar(provider, (wallet, nonce) =>
      new Contract(complianceAddress, COMPLIANCE_ABI, wallet).addModule(modules.maxBalance, { nonce })
    );
  }

  for (const address of [modules.countryAllow, modules.maxHolders]) {
    if (await compliance.isModuleBound(address)) continue;
    await enviar(provider, (wallet, nonce) => new Contract(complianceAddress, COMPLIANCE_ABI, wallet).addModule(address, { nonce }));
  }

  const country = new Contract(modules.countryAllow, MODULE_ABI, provider);
  const faltan: number[] = [];
  for (const codigo of paises) {
    if (!(await country.isCountryAllowed(complianceAddress, codigo))) faltan.push(codigo);
  }
  if (faltan.length > 0) {
    const data = country.interface.encodeFunctionData("batchAllowCountries", [faltan]);
    await enviar(provider, (wallet, nonce) =>
      new Contract(complianceAddress, COMPLIANCE_ABI, wallet).callModuleFunction(data, modules.countryAllow, { nonce })
    );
  }

  const holders = new Contract(modules.maxHolders, MODULE_ABI, provider);
  const tope = (await holders.getMaxHoldersLimit(complianceAddress)) as bigint;
  if (tope !== topeInversores) {
    const data = holders.interface.encodeFunctionData("setMaxHolders", [topeInversores]);
    await enviar(provider, (wallet, nonce) =>
      new Contract(complianceAddress, COMPLIANCE_ABI, wallet).callModuleFunction(data, modules.maxHolders, { nonce })
    );
  }

  const maxBalance = new Contract(modules.maxBalance, MODULE_ABI, provider);
  const balanceData = maxBalance.interface.encodeFunctionData("setMaxBalance", [saldoMaximo]);
  await enviar(provider, (wallet, nonce) =>
    new Contract(complianceAddress, COMPLIANCE_ABI, wallet).callModuleFunction(balanceData, modules.maxBalance, { nonce })
  );

  return leerReglas(tokenAddress);
}

export async function leerReglas(tokenAddress: string): Promise<ReglaVista> {
  const provider = providerOf();
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const complianceAddress = getAddress((await token.compliance()) as string);
  const saved = readConfig().complianceModules;
  if (!saved) {
    return { compliance: complianceAddress, activas: false, paises: "Sin activar", saldoMaximo: "—", topeInversores: "—" };
  }
  const compliance = new Contract(complianceAddress, COMPLIANCE_ABI, provider);
  const countryBound = (await compliance.isModuleBound(saved.countryAllow)) as boolean;
  const balanceBound = (await compliance.isModuleBound(saved.maxBalance)) as boolean;
  const holdersBound = (await compliance.isModuleBound(saved.maxHolders)) as boolean;
  const country = new Contract(saved.countryAllow, MODULE_ABI, provider);
  const permitidos: string[] = [];
  if (countryBound) {
    for (const [codigo, nombre] of Object.entries(NOMBRES_PAIS)) {
      if (await country.isCountryAllowed(complianceAddress, Number(codigo))) permitidos.push(nombre);
    }
  }
  const holders = new Contract(saved.maxHolders, MODULE_ABI, provider);
  const tope = holdersBound ? ((await holders.getMaxHoldersLimit(complianceAddress)) as bigint) : 0n;
  const maxBalance = new Contract(saved.maxBalance, MODULE_ABI, provider);
  const eventos = balanceBound ? await maxBalance.queryFilter(maxBalance.filters.MaxBalanceSet(complianceAddress), 0) : [];
  const ultimo = eventos.at(-1);
  const decimals = Number(await token.decimals());
  const saldo = ultimo && "args" in ultimo ? formatTokenAmount(ultimo.args._maxBalance as bigint, decimals) : balanceBound ? formatTokenAmount(parseUnits("1000", decimals), decimals) : "—";
  return {
    compliance: complianceAddress,
    activas: countryBound && balanceBound && holdersBound && permitidos.length > 0 && tope > 0n,
    paises: permitidos.length > 0 ? permitidos.join(", ") : "Sin países permitidos",
    saldoMaximo: saldo,
    topeInversores: tope > 0n ? tope.toString() : "—",
  };
}

export async function mintear(tokenAddress: string, destino: string, cantidad: string) {
  const provider = providerOf();
  const agent = new Wallet(STAFF_KEY, provider);
  const token = new Contract(tokenAddress, TOKEN_ABI, agent);
  const registry = new Contract(await token.identityRegistry(), REGISTRY_ABI, provider);
  const wallet = getAddress(destino);
  if (!(await registry.isVerified(wallet))) {
    throw new Error("Ese inversor no está verificado en este fideicomiso.");
  }
  const decimals = Number(await token.decimals());
  const amount = parseUnits(cantidad, decimals);
  if (amount <= 0n) throw new Error("La cantidad tiene que ser mayor a cero.");
  const ficha = await prisma.fideicomiso.findUnique({ where: { token: getAddress(tokenAddress) } });
  if (ficha?.minimoInversor) {
    const minimo = parseUnits(ficha.minimoInversor, decimals);
    if (amount < minimo) throw new Error("La emisión es menor al mínimo por inversor.");
  }
  if (ficha?.maximoInversor) {
    const maximo = parseUnits(ficha.maximoInversor, decimals);
    const saldo = (await token.balanceOf(wallet)) as bigint;
    if (saldo + amount > maximo) throw new Error("La emisión supera el máximo por inversor.");
  }
  if (ficha?.supplyMaxima) {
    const tope = parseUnits(ficha.supplyMaxima, decimals);
    const supply = (await token.totalSupply()) as bigint;
    if (supply + amount > tope) throw new Error("La emisión supera la supply máxima.");
  }
  const compliance = new Contract(await token.compliance(), COMPLIANCE_ABI, provider);
  if (!(await compliance.canTransfer(ZERO, wallet, amount))) {
    throw new Error("El compliance no permite mintear esa cantidad a ese inversor.");
  }
  const nonce = await provider.getTransactionCount(agent.address, "pending");
  const tx = await token.mint(wallet, amount, { nonce });
  const receipt = await tx.wait();
  return { hash: receipt?.hash ?? tx.hash, cantidad: formatTokenAmount(amount, decimals) };
}

export async function comprobarTransferencia(tokenAddress: string, desde: string, destino: string, cantidad: string): Promise<Comprobacion> {
  const provider = providerOf();
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const registry = new Contract(await token.identityRegistry(), REGISTRY_ABI, provider);
  const from = getAddress(desde);
  const to = getAddress(destino);
  const decimals = Number(await token.decimals());
  const amount = parseUnits(cantidad, decimals);
  const ficha = await prisma.fideicomiso.findUnique({ where: { token: getAddress(tokenAddress) } });
  if (ficha && !ficha.transferenciasEntreInversores) {
    return { permitido: false, verificado: true, motivo: "Este fideicomiso no permite transferencias entre inversores." };
  }
  if (ficha && ficha.lockupDias > 0 && ficha.fechaInicio) {
    const inicio = new Date(`${ficha.fechaInicio}T00:00:00`);
    const fin = new Date(inicio);
    fin.setDate(fin.getDate() + ficha.lockupDias);
    if (Date.now() < fin.getTime()) {
      return {
        permitido: false,
        verificado: true,
        motivo: `El período de bloqueo sigue vigente hasta el ${fin.toLocaleDateString("es-AR")}.`,
      };
    }
  }
  const verificado = (await registry.isVerified(to)) as boolean;
  if (!verificado) {
    return { permitido: false, verificado: false, motivo: "El destino no tiene la identidad verificada en este fideicomiso." };
  }
  const complianceAddress = getAddress((await token.compliance()) as string);
  const compliance = new Contract(complianceAddress, COMPLIANCE_ABI, provider);
  let permitido = false;
  try {
    permitido = (await compliance.canTransfer(from, to, amount)) as boolean;
  } catch {
    return { permitido: false, verificado: true, motivo: "El compliance no pudo evaluar la transferencia." };
  }
  if (permitido) return { permitido: true, verificado: true, motivo: null };
  const bound = (await compliance.getModules()) as string[];
  for (const address of bound) {
    const module = new Contract(address, MODULE_ABI, provider);
    const nombre = (await module.name()) as string;
    try {
      const ok = (await module.moduleCheck(from, to, amount, complianceAddress)) as boolean;
      if (!ok) return { permitido: false, verificado: true, motivo: motivoDe(nombre) };
    } catch {
      return { permitido: false, verificado: true, motivo: motivoDe(nombre) };
    }
  }
  return { permitido: false, verificado: true, motivo: "El compliance rechazó la transferencia." };
}

export async function transferirInversor(email: string, fideicomisoId: string, destino: string, cantidad: string, enviar: boolean) {
  const user = await prisma.user.findUnique({ where: { email }, include: { kyc: true } });
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: fideicomisoId } });
  if (!user?.walletAddress || !user.walletKeyEnc) throw new Error("Esta cuenta no tiene wallet de prueba.");
  if (!fideicomiso?.token) throw new Error("No encuentro ese fideicomiso.");
  const chequeo = await comprobarTransferencia(fideicomiso.token, user.walletAddress, destino, cantidad);
  if (!enviar || !chequeo.permitido) return { ...chequeo, hash: null as string | null };
  const provider = providerOf();
  const investor = new Wallet(decryptPrivateKey(user.walletKeyEnc), provider);
  const token = new Contract(fideicomiso.token, TOKEN_ABI, investor);
  const nonce = await provider.getTransactionCount(investor.address, "pending");
  const tx = await token.transfer(getAddress(destino), parseUnits(cantidad, Number(await token.decimals())), { nonce });
  const receipt = await tx.wait();
  return { ...chequeo, hash: receipt?.hash ?? tx.hash };
}

export async function historial(tokenAddress: string, wallet?: string) {
  const provider = providerOf();
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const decimals = Number(await token.decimals());
  const events = await token.queryFilter(token.filters.Transfer(), 0);
  const filtro = wallet?.toLowerCase();
  const movimientos: Movimiento[] = [];
  for (const event of events) {
    if (!("args" in event)) continue;
    const desde = getAddress(String(event.args.from));
    const hacia = getAddress(String(event.args.to));
    if (filtro && desde.toLowerCase() !== filtro && hacia.toLowerCase() !== filtro) continue;
    movimientos.push({
      hash: event.transactionHash,
      desde,
      hacia,
      cantidad: formatTokenAmount(event.args.value as bigint, decimals),
    });
  }
  return movimientos.reverse();
}
