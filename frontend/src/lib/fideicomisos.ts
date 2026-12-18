/**
 * Fideicomisos locales.
 * El alta llama a TREXFactory.deployTREXSuite con la cuenta dueña de la factory.
 * Las operaciones posteriores las firma la cuenta 1 desde la interfaz.
 */

import { Contract, JsonRpcProvider, Wallet, getAddress, id, zeroPadValue } from "ethers";
import * as fs from "fs";
import * as path from "path";
import { prisma } from "@/lib/prisma";
import { activarReglas, type OpcionesReglas } from "@/lib/reglas";
import { formatCantidadIngresada, formatTokenAmount } from "@/utils/formatting";
import { datosDeFila, errorSiNoSePuedeDesplegar } from "@/lib/borradorFideicomiso";

const DEPLOYER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const STAFF_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const STAFF_ACCOUNT = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const ZERO = "0x0000000000000000000000000000000000000000";
const SUITE_EVENT = id("TREXSuiteDeployed(address,address,address,address,address,address,string)");

const FACTORY_ABI = [
  "function getToken(string) view returns (address)",
  "function deployTREXSuite(string,(address,string,string,uint8,address,address,address[],address[],address[],bytes[]),(uint256[],address[],uint256[][]))",
];

const TOKEN_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function paused() view returns (bool)",
  "function identityRegistry() view returns (address)",
  "function balanceOf(address) view returns (uint256)",
  "function isFrozen(address) view returns (bool)",
  "function unpause()",
];

const REGISTRY_ABI = [
  "event IdentityRegistered(address indexed investorAddress, address indexed identity)",
  "event IdentityRemoved(address indexed investorAddress, address indexed identity)",
  "function identityStorage() view returns (address)",
  "function contains(address) view returns (bool)",
];

interface LocalConfig {
  chainId: number;
  rpc: string;
  deployer: string;
  contracts: {
    token?: string;
    identityRegistry?: string;
    claimIssuer?: string;
    investmentClassRegistry?: string;
  };
}

export type InversorFideicomiso = {
  wallet: string;
  saldo: string;
  email: string | null;
  nombre: string | null;
  habilitado: boolean;
  congelado: boolean;
};

export type FichaFideicomiso = {
  tipoActivo: string;
  fiduciario: string;
  fiduciante: string;
  beneficiarios: string;
  cuit: string;
  numeroContrato: string;
  fechaInicio: string;
  fechaVencimiento: string;
  moneda: string;
  descripcion: string;
  contratoNombre: string;
  prospectoNombre: string;
  decimales: number;
  valorNominal: string;
  montoObjetivo: string;
  maxInversores: number;
  minimoInversor: string;
  maximoInversor: string;
  paises: string;
  lockupDias: number;
  transferenciasEntreInversores: boolean;
  owner: string;
  agentes: string;
  trustedIssuer: string;
};

export type FideicomisoVista = {
  id: string;
  nombre: string;
  simbolo: string;
  salt: string;
  token: string;
  identityRegistry: string;
  txHash: string | null;
  estado: string;
  supply: string;
  supplyMaxima: string | null;
  inversores: number;
  clase: string;
  registrados: InversorFideicomiso[];
  ficha: FichaFideicomiso | null;
};

function readConfig(): LocalConfig {
  const file = path.join(process.cwd(), "public", "config", "contracts.local.json");
  if (!fs.existsSync(file)) {
    throw new Error("No está el deploy local. Corré el despliegue de Anvil antes de crear un fideicomiso.");
  }
  const config = JSON.parse(fs.readFileSync(file, "utf8")) as LocalConfig;
  if (config.chainId !== 31337) throw new Error("Los fideicomisos de prueba solo se despliegan en Anvil.");
  return config;
}

function providerOf(config: LocalConfig) {
  return new JsonRpcProvider(config.rpc.replace("localhost", "127.0.0.1"), 31337, {
    staticNetwork: true,
    cacheTimeout: -1,
  });
}

async function factoryAddress(provider: JsonRpcProvider) {
  const logs = await provider.getLogs({ fromBlock: 0, toBlock: "latest", topics: [SUITE_EVENT] });
  const found = logs[0]?.address;
  if (!found) throw new Error("No encuentro la TREX Factory en Anvil. Volvé a desplegar la suite.");
  return found;
}

async function registrosVinculados(provider: JsonRpcProvider, registry: string) {
  const ir = new Contract(registry, REGISTRY_ABI, provider);
  try {
    const storage = getAddress((await ir.identityStorage()) as string);
    const linked = (await new Contract(
      storage,
      ["function linkedIdentityRegistries() view returns (address[])"],
      provider
    ).linkedIdentityRegistries()) as string[];
    if (linked.length > 0) return linked.map((item) => getAddress(item));
  } catch {
    /* Si el registro no comparte almacenamiento, miramos solo el suyo. */
  }
  return [getAddress(registry)];
}

async function inversoresDe(provider: JsonRpcProvider, registry: string, token: string, decimals: number) {
  const tokenContract = new Contract(token, TOKEN_ABI, provider);
  const fuentes = await registrosVinculados(provider, registry);
  const registered = [];
  const removed = [];
  for (const address of fuentes) {
    const ir = new Contract(address, REGISTRY_ABI, provider);
    const [altas, bajas] = await Promise.all([
      ir.queryFilter(ir.filters.IdentityRegistered(), 0),
      ir.queryFilter(ir.filters.IdentityRemoved(), 0),
    ]);
    registered.push(...altas);
    removed.push(...bajas);
  }
  const events = [...registered, ...removed].sort((a, b) => a.blockNumber - b.blockNumber || a.index - b.index);
  const activos = new Set<string>();
  for (const event of events) {
    if (!("args" in event)) continue;
    const wallet = getAddress(String(event.args.investorAddress));
    if (event.eventName === "IdentityRemoved") activos.delete(wallet);
    else activos.add(wallet);
  }
  const actual = new Contract(registry, REGISTRY_ABI, provider);
  const wallets: string[] = [];
  for (const wallet of activos) {
    if (await actual.contains(wallet)) wallets.push(wallet);
  }
  const saldos = await Promise.all(
    wallets.map(async (wallet) => ({
      wallet,
      saldo: formatTokenAmount(await tokenContract.balanceOf(wallet), decimals),
    }))
  );
  return saldos;
}

async function claseDe(provider: JsonRpcProvider, token: string, registry: string | undefined) {
  if (!registry) return "Sin registro de clases";
  try {
    const registered = id("InvestmentClassRegistered(address,string,string,uint256)");
    const logs = await provider.getLogs({
      address: registry,
      fromBlock: 0,
      toBlock: "latest",
      topics: [registered, zeroPadValue(token, 32)],
    });
    if (logs.length === 0) return "Sin clase";
    const classes = new Contract(registry, ["function getClass(address) view returns (string)"], provider);
    return (await classes.getClass(token)) as string;
  } catch {
    return "Sin clase";
  }
}

function fichaDe(row: {
  tipoActivo?: string;
  fiduciario?: string;
  fiduciante?: string;
  beneficiarios?: string;
  cuit?: string;
  numeroContrato?: string;
  fechaInicio?: string;
  fechaVencimiento?: string;
  moneda?: string;
  descripcion?: string;
  contratoNombre?: string;
  prospectoNombre?: string;
  decimales?: number;
  valorNominal?: string;
  montoObjetivo?: string;
  maxInversores?: number;
  minimoInversor?: string;
  maximoInversor?: string;
  paises?: string;
  lockupDias?: number;
  transferenciasEntreInversores?: boolean;
  owner?: string;
  agentes?: string;
  trustedIssuer?: string;
}): FichaFideicomiso | null {
  if (!row.tipoActivo) return null;
  return {
    tipoActivo: row.tipoActivo,
    fiduciario: row.fiduciario ?? "",
    fiduciante: row.fiduciante ?? "",
    beneficiarios: row.beneficiarios ?? "",
    cuit: row.cuit ?? "",
    numeroContrato: row.numeroContrato ?? "",
    fechaInicio: row.fechaInicio ?? "",
    fechaVencimiento: row.fechaVencimiento ?? "",
    moneda: row.moneda ?? "",
    descripcion: row.descripcion ?? "",
    contratoNombre: row.contratoNombre ?? "",
    prospectoNombre: row.prospectoNombre ?? "",
    decimales: row.decimales ?? 18,
    valorNominal: row.valorNominal ?? "",
    montoObjetivo: row.montoObjetivo ?? "",
    maxInversores: row.maxInversores ?? 0,
    minimoInversor: row.minimoInversor ?? "",
    maximoInversor: row.maximoInversor ?? "",
    paises: row.paises ?? "",
    lockupDias: row.lockupDias ?? 0,
    transferenciasEntreInversores: row.transferenciasEntreInversores ?? true,
    owner: row.owner ?? "",
    agentes: row.agentes ?? "",
    trustedIssuer: row.trustedIssuer ?? "",
  };
}

async function vistaDe(
  row: {
    id: string;
    nombre: string;
    simbolo: string;
    salt: string | null;
    token: string | null;
    identityRegistry: string;
    txHash: string | null;
    estadoAlta?: string;
    supplyMaxima?: string;
    tipoActivo?: string;
    fiduciario?: string;
    fiduciante?: string;
    beneficiarios?: string;
    cuit?: string;
    numeroContrato?: string;
    fechaInicio?: string;
    fechaVencimiento?: string;
    moneda?: string;
    descripcion?: string;
    contratoNombre?: string;
    prospectoNombre?: string;
    decimales?: number;
    valorNominal?: string;
    montoObjetivo?: string;
    maxInversores?: number;
    minimoInversor?: string;
    maximoInversor?: string;
    paises?: string;
    lockupDias?: number;
    transferenciasEntreInversores?: boolean;
    owner?: string;
    agentes?: string;
    trustedIssuer?: string;
  },
  provider: JsonRpcProvider,
  classRegistry: string | undefined,
  conInversores: boolean
): Promise<FideicomisoVista> {
  const ficha = fichaDe(row);
  if (!row.token || row.estadoAlta === "BORRADOR") {
    return {
      id: row.id,
      nombre: row.nombre,
      simbolo: row.simbolo || "Sin símbolo",
      salt: row.salt ?? "",
      token: "",
      identityRegistry: row.identityRegistry,
      txHash: null,
      estado: "Borrador",
      supply: "—",
      supplyMaxima: row.supplyMaxima ? formatCantidadIngresada(row.supplyMaxima) : null,
      inversores: 0,
      clase: "Sin desplegar",
      registrados: [],
      ficha,
    };
  }
  let estado = "Sin conexión";
  let supply = "—";
  let supplyMaxima: string | null = row.supplyMaxima ? formatCantidadIngresada(row.supplyMaxima) : null;
  let registrados: InversorFideicomiso[] = [];
  let inversores = 0;
  let clase = "Sin clase";
  try {
    const token = new Contract(row.token, TOKEN_ABI, provider);
    const [paused, rawSupply, decimals] = await Promise.all([
      token.paused() as Promise<boolean>,
      token.totalSupply() as Promise<bigint>,
      token.decimals() as Promise<number>,
    ]);
    estado = paused ? "Pausado" : "Activo";
    const places = Number(decimals);
    supply = formatTokenAmount(rawSupply, places);
    if (!supplyMaxima) {
      try {
        const cap = (await new Contract(row.token, ["function cap() view returns (uint256)"], provider).cap()) as bigint;
        if (cap > 0n) supplyMaxima = formatTokenAmount(cap, places);
      } catch {
        supplyMaxima = null;
      }
    }
    const saldos = await inversoresDe(provider, row.identityRegistry, row.token, Number(decimals));
    inversores = saldos.length;
    clase = await claseDe(provider, row.token, classRegistry);
    if (conInversores && saldos.length > 0) {
      const users = await prisma.user.findMany({
        where: { walletAddress: { not: null } },
        include: { kyc: true },
      });
      const porWallet = new Map(
        users
          .filter((user) => user.walletAddress)
          .map((user) => [user.walletAddress!.toLowerCase(), user])
      );
      registrados = await Promise.all(
        saldos.map(async (item) => {
          const user = porWallet.get(item.wallet.toLowerCase());
          return {
            wallet: item.wallet,
            saldo: item.saldo,
            email: user?.email ?? null,
            nombre: user?.kyc?.nombre ?? null,
            habilitado: user?.kyc?.habilitado ?? false,
            congelado: Boolean(await token.isFrozen(item.wallet)),
          };
        })
      );
    }
  } catch {
    estado = "Sin conexión";
  }
  return {
    id: row.id,
    nombre: row.nombre,
    simbolo: row.simbolo,
    salt: row.salt ?? "",
    token: row.token,
    identityRegistry: row.identityRegistry,
    txHash: row.txHash,
    estado,
    supply,
    supplyMaxima,
    inversores,
    clase,
    registrados,
    ficha,
  };
}

export async function asegurarSemilla() {
  const config = readConfig();
  const token = config.contracts.token;
  const identityRegistry = config.contracts.identityRegistry;
  if (!token || !identityRegistry) return;
  const tokenAddress = getAddress(token);
  const registryAddress = getAddress(identityRegistry);
  const known = await prisma.fideicomiso.findUnique({ where: { token: tokenAddress } });
  if (known) return;
  const provider = providerOf(config);
  let nombre = "FideiToken";
  let simbolo = "FDT";
  try {
    const contract = new Contract(token, TOKEN_ABI, provider);
    nombre = (await contract.name()) as string;
    simbolo = (await contract.symbol()) as string;
  } catch {
    /* Si Anvil no responde, igual dejamos el fideicomiso ya desplegado. */
  }
  const data = { nombre, simbolo, token: tokenAddress, identityRegistry: registryAddress };
  const semilla = await prisma.fideicomiso.findUnique({ where: { salt: "fidei-local" } });
  if (semilla) {
    await prisma.fideicomiso.update({ where: { id: semilla.id }, data });
    return;
  }
  await prisma.fideicomiso.create({ data: { ...data, salt: "fidei-local" } });
}

export async function listarFideicomisos() {
  await asegurarSemilla();
  const config = readConfig();
  const provider = providerOf(config);
  const rows = await prisma.fideicomiso.findMany({ orderBy: { createdAt: "asc" } });
  return Promise.all(rows.map((row) => vistaDe(row, provider, config.contracts.investmentClassRegistry, false)));
}

export async function obtenerFideicomiso(id: string) {
  await asegurarSemilla();
  const row = await prisma.fideicomiso.findUnique({ where: { id } });
  if (!row) return null;
  const config = readConfig();
  return vistaDe(row, providerOf(config), config.contracts.investmentClassRegistry, true);
}

export async function desplegarFideicomiso(nombre: string, simbolo: string, opciones: OpcionesReglas & { compartirRegistro?: boolean } = {}) {
  const config = readConfig();
  const claimIssuer = config.contracts.claimIssuer;
  if (!claimIssuer) throw new Error("El deploy local no tiene el emisor de claims.");
  const provider = providerOf(config);
  const owner = new Wallet(DEPLOYER_KEY, provider);
  const factory = new Contract(await factoryAddress(provider), FACTORY_ABI, owner);
  let registroCompartido = ZERO;
  if (opciones.compartirRegistro) {
    if (!config.contracts.identityRegistry) throw new Error("No hay un registro de identidad para compartir.");
    const plataforma = new Contract(config.contracts.identityRegistry, ["function identityStorage() view returns (address)"], provider);
    registroCompartido = getAddress((await plataforma.identityStorage()) as string);
  }
  const salt = `fidei-${simbolo.toLowerCase()}-${Date.now()}`;
  let nonce = await provider.getTransactionCount(owner.address, "pending");
  const tx = await factory.deployTREXSuite(
    salt,
    [owner.address, nombre, simbolo, 18, registroCompartido, ZERO, [owner.address, STAFF_ACCOUNT], [owner.address, STAFF_ACCOUNT], [], []],
    [[1], [claimIssuer], [[1]]],
    { nonce }
  );
  const receipt = await tx.wait();
  if (!receipt) throw new Error("La factory no confirmó el despliegue.");
  nonce += 1;
  const token = getAddress((await factory.getToken(salt)) as string);
  if (token === ZERO) throw new Error("La factory no devolvió el token.");
  const tokenContract = new Contract(token, TOKEN_ABI, owner);
  const identityRegistry = getAddress((await tokenContract.identityRegistry()) as string);
  const unpause = await tokenContract.unpause({ nonce });
  await unpause.wait();
  const row = await prisma.fideicomiso.create({
    data: { nombre, simbolo, salt, token, identityRegistry, txHash: receipt.hash },
  });
  try {
    await activarReglas(token, opciones);
  } catch {
    /* El token ya existe. Las reglas se pueden activar desde Cumplimiento. */
  }
  return vistaDe(row, provider, config.contracts.investmentClassRegistry, false);
}

export async function desplegarBorrador(id: string) {
  const fila = await prisma.fideicomiso.findUnique({ where: { id } });
  if (!fila) throw new Error("No encuentro ese borrador.");
  if (fila.estadoAlta !== "BORRADOR") throw new Error("Este fideicomiso ya está desplegado.");
  const datos = datosDeFila(fila);
  const error = errorSiNoSePuedeDesplegar(datos);
  if (error) throw new Error(error);

  const config = readConfig();
  const claimIssuer = config.contracts.claimIssuer;
  if (!claimIssuer) throw new Error("El deploy local no tiene el emisor de claims.");
  if (!config.contracts.identityRegistry) throw new Error("No hay un registro de identidad para compartir.");
  const provider = providerOf(config);
  const firmante = new Wallet(DEPLOYER_KEY, provider);
  const factory = new Contract(await factoryAddress(provider), FACTORY_ABI, firmante);
  const plataforma = new Contract(
    config.contracts.identityRegistry,
    ["function identityStorage() view returns (address)"],
    provider
  );
  const registroCompartido = getAddress((await plataforma.identityStorage()) as string);
  const owner = getAddress(datos.owner);
  const agentes = [...new Set([owner, ...datos.agentes.map((item) => getAddress(item))])];
  const esFirmante = (item: string) => item.toLowerCase() === firmante.address.toLowerCase();
  const esAgente = (item: string) => item.toLowerCase() === STAFF_ACCOUNT.toLowerCase();
  if (!agentes.some((item) => esFirmante(item) || esAgente(item))) {
    throw new Error("Incluí la cuenta 0 o la cuenta 1 como owner o agente para poder activar el token.");
  }

  const salt = `fidei-${datos.simbolo.toLowerCase()}-${Date.now()}`;
  const nonce = await provider.getTransactionCount(firmante.address, "pending");
  const tx = await factory.deployTREXSuite(
    salt,
    [owner, datos.nombreToken, datos.simbolo.toUpperCase(), datos.decimales, registroCompartido, ZERO, agentes, agentes, [], []],
    [[1], [getAddress(claimIssuer)], [[1]]],
    { nonce }
  );
  const receipt = await tx.wait();
  if (!receipt) throw new Error("La factory no confirmó el despliegue.");
  const token = getAddress((await factory.getToken(salt)) as string);
  if (token === ZERO) throw new Error("La factory no devolvió el token.");
  const activador = agentes.some(esFirmante) ? firmante : new Wallet(STAFF_KEY, provider);
  const tokenContract = new Contract(token, TOKEN_ABI, activador);
  const identityRegistry = getAddress((await tokenContract.identityRegistry()) as string);
  const unpause = await tokenContract.unpause({ nonce: await provider.getTransactionCount(activador.address, "pending") });
  await unpause.wait();
  const row = await prisma.fideicomiso.update({
    where: { id },
    data: {
      salt,
      token,
      identityRegistry,
      txHash: receipt.hash,
      estadoAlta: "DESPLEGADO",
      simbolo: datos.simbolo.toUpperCase(),
    },
  });
  try {
    await activarReglas(token, {
      paises: datos.paises,
      saldoMaximo: datos.maximoInversor,
      topeInversores: datos.maxInversores,
    });
  } catch {
    /* El token ya existe. Las reglas se pueden activar desde Cumplimiento. */
  }
  return vistaDe(row, provider, config.contracts.investmentClassRegistry, false);
}
