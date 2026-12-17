/**
 * Firma del claim de KYC. La misma fórmula que ClaimIssuer.isClaimValid:
 * keccak256(abi.encode(identity, topic, data)), con el prefijo de mensaje de 32 bytes.
 */

import { AbiCoder, Wallet, getBytes, keccak256 } from "ethers";

export const KYC_TOPIC = 1n;
export const ARGENTINA = 32;

export function kycClaimData(): string {
  return AbiCoder.defaultAbiCoder().encode(["string"], ["KYC aprobado por la plataforma"]);
}

export async function signKycClaim(privateKey: string, identity: string): Promise<string> {
  const data = kycClaimData();
  const dataHash = keccak256(
    AbiCoder.defaultAbiCoder().encode(["address", "uint256", "bytes"], [identity, KYC_TOPIC, data])
  );
  return new Wallet(privateKey).signMessage(getBytes(dataHash));
}
