import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "leash_session";
export const SESSION_TTL_SEC = 12 * 60 * 60;

export interface Session {
  address: string;
  exp: number;
}

function secret(): Buffer {
  const s = process.env.SESSION_SECRET;
  if (!s || Buffer.from(s, "base64").length !== 32) throw new Error("SESSION_SECRET must be 32 bytes, base64");
  return Buffer.from(s, "base64");
}

function mac(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function encodeSession(address: string, nowSec = Math.floor(Date.now() / 1000)): string {
  const payload = Buffer.from(JSON.stringify({ address, exp: nowSec + SESSION_TTL_SEC })).toString("base64url");
  return `${payload}.${mac(payload)}`;
}

export function decodeSession(value: string | undefined): Session | null {
  if (!value) return null;
  const [payload, sig, extra] = value.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  const want = Buffer.from(mac(payload));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (typeof s.address !== "string" || typeof s.exp !== "number") return null;
    return s.exp > Date.now() / 1000 ? s : null;
  } catch {
    return null;
  }
}
