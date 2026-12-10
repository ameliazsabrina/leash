import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "@/server/env";

export interface EncryptedKey {
  ciphertext: string;
  iv: string;
  tag: string;
}

function masterKey(): Buffer {
  return Buffer.from(env().AGENT_KEY_ENCRYPTION_KEY, "base64");
}

export function encryptKey(privateKey: Uint8Array, aad: string): EncryptedKey {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey(), iv);
  cipher.setAAD(Buffer.from(aad));
  const ciphertext = Buffer.concat([cipher.update(privateKey), cipher.final()]);
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
  };
}

export function decryptKey(enc: EncryptedKey, aad: string): Uint8Array {
  const decipher = createDecipheriv("aes-256-gcm", masterKey(), Buffer.from(enc.iv, "base64"));
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(Buffer.from(enc.tag, "base64"));
  return new Uint8Array(
    Buffer.concat([decipher.update(Buffer.from(enc.ciphertext, "base64")), decipher.final()]),
  );
}
