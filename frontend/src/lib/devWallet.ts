/**
 * Wallet de prueba del inversor. La clave se cifra y queda en SQLite.
 * Solo para Anvil. En producción la clave no pasa por el servidor.
 */

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";
import { JsonRpcProvider, Wallet, parseEther } from "ethers";
import { prisma } from "@/lib/prisma";
import { Perfil } from "@/lib/perfil";

const ANVIL_FUNDER = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

function encryptionKey(): Buffer {
  const secret = process.env.WALLET_ENCRYPTION_KEY;
  if (!secret) throw new Error("Falta WALLET_ENCRYPTION_KEY");
  return scryptSync(secret, "fideitoken-dev", 32);
}

export function decryptPrivateKey(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(":");
  if (!ivHex || !tagHex || !dataHex) throw new Error("La clave guardada no se puede leer.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
}

export function encryptPrivateKey(privateKey: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(privateKey, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

async function fundFromAnvil(address: string) {
  const rpc = (process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545").replace(
    "localhost",
    "127.0.0.1"
  );
  const provider = new JsonRpcProvider(rpc);
  const funder = new Wallet(ANVIL_FUNDER, provider);
  const nonce = await provider.getTransactionCount(funder.address);
  const tx = await funder.sendTransaction({ to: address, value: parseEther("1"), nonce });
  await tx.wait();
}

export async function ensureProfileAndWallet(userId: string, email: string, perfil: Perfil) {
  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current) return;

  if (perfil === "ADMIN" || current.walletAddress) {
    await prisma.user.update({ where: { id: userId }, data: { perfil } });
    return;
  }

  const created = Wallet.createRandom();
  await prisma.user.update({
    where: { id: userId },
    data: {
      perfil,
      walletAddress: created.address,
      walletKeyEnc: encryptPrivateKey(created.privateKey),
    },
  });

  try {
    await fundFromAnvil(created.address);
  } catch (error) {
    console.error("No se pudo fondear la wallet de prueba:", error);
  }
}
