import "server-only";
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { SIGN_IN_PURPOSE } from "@/lib/chain";
import { verifyArbitrary, type ArbitraryProof } from "@/server/auth/adena-sig";
import { isGnoAddress } from "@/server/chain/address";
import { collections } from "@/server/db/collections";
import { env } from "@/server/env";

const NONCE_TTL_MS = 5 * 60 * 1000;

export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return origin === new URL(env().APP_URL).origin;
}

export function signInMessage(address: string, nonce: string, issuedAt: Date, expiresAt: Date): string {
  const { APP_URL, GNO_CHAIN_ID } = env();
  const url = new URL(APP_URL);
  return [
    `${url.host} wants you to sign in with your Gno.land account:`,
    address,
    "",
    "Sign in to the Leash dashboard. This is free and sends no transaction.",
    "",
    `URI: ${url.origin}`,
    `Chain ID: ${GNO_CHAIN_ID}`,
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt.toISOString()}`,
    `Expiration Time: ${expiresAt.toISOString()}`,
  ].join("\n");
}

export async function createNonce(address: string): Promise<{ nonce: string; message: string; chainId: string } | null> {
  if (!isGnoAddress(address)) return null;
  const nonce = randomBytes(16).toString("hex");
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + NONCE_TTL_MS);
  const message = signInMessage(address, nonce, issuedAt, expiresAt);
  const { authNonces } = await collections();
  await authNonces.insertOne({ _id: new ObjectId(), nonce, address, message, expiresAt });
  return { nonce, message, chainId: env().GNO_CHAIN_ID };
}

export async function consumeNonce(address: string, nonce: string, proof: ArbitraryProof): Promise<boolean> {
  if (!isGnoAddress(address) || typeof nonce !== "string") return false;
  const { authNonces, owners } = await collections();
  const doc = await authNonces.findOneAndDelete({ nonce, address, expiresAt: { $gt: new Date() } });
  if (!doc) return false;
  const ok = await verifyArbitrary(proof, {
    signer: address,
    chainId: env().GNO_CHAIN_ID,
    data: doc.message,
    origin: new URL(env().APP_URL).origin,
    purpose: SIGN_IN_PURPOSE,
  });
  if (!ok) return false;
  const now = new Date();
  await owners.updateOne(
    { address },
    { $set: { lastSignInAt: now }, $setOnInsert: { _id: new ObjectId(), createdAt: now } },
    { upsert: true },
  );
  return true;
}
