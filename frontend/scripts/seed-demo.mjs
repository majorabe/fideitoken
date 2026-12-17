/**
 * Deja dos inversores de ejemplo con wallet de prueba.
 * No reemplaza una wallet que ya exista y no imprime claves.
 */

import { createCipheriv, randomBytes, scryptSync } from "crypto";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";
import { JsonRpcProvider, Wallet, parseEther } from "ethers";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEPLOYER = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const INVERSORES = ["inversor@trex.com", "socio@trex.com"];

function cargarEnv(archivo) {
  const texto = readFileSync(archivo, "utf8");
  for (const linea of texto.split("\n")) {
    const match = linea.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^"|"$/g, "");
  }
}

function cifrar(clave) {
  const secreto = process.env.WALLET_ENCRYPTION_KEY;
  if (!secreto) throw new Error("Falta WALLET_ENCRYPTION_KEY");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", scryptSync(secreto, "fideitoken-dev", 32), iv);
  const cifrado = Buffer.concat([cipher.update(clave, "utf8"), cipher.final()]);
  return `${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${cifrado.toString("hex")}`;
}

cargarEnv(join(root, ".env.local"));
const prisma = new PrismaClient();
const provider = new JsonRpcProvider("http://127.0.0.1:8545", 31337, { staticNetwork: true, cacheTimeout: -1 });

for (const email of INVERSORES) {
  const actual = await prisma.user.findUnique({ where: { email } });
  if (actual?.walletAddress) {
    console.log(`${email} ya tiene wallet`);
    continue;
  }
  const creada = Wallet.createRandom();
  const data = {
    perfil: "INVERSOR",
    walletAddress: creada.address,
    walletKeyEnc: cifrar(creada.privateKey),
  };
  if (actual) {
    await prisma.user.update({ where: { id: actual.id }, data });
  } else {
    await prisma.user.create({ data: { email, ...data } });
  }
  const fondeador = new Wallet(DEPLOYER, provider);
  const nonce = await provider.getTransactionCount(fondeador.address, "pending");
  const tx = await fondeador.sendTransaction({ to: creada.address, value: parseEther("1"), nonce });
  await tx.wait();
  console.log(`${email} listo`);
}

await prisma.$disconnect();
