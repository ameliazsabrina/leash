import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { collections, type OAuthClientDoc, type OAuthClientMetadata } from "@/server/db/collections";

export class ClientError extends Error {}

const CIMD_MAX_BYTES = 32 * 1024;
const CIMD_TIMEOUT_MS = 5000;
const CIMD_FRESH_MS = 60 * 60 * 1000;

export interface ResolvedClient {
  clientId: string;
  kind: "cimd" | "dcr";
  metadata: OAuthClientMetadata;
}

export function isCimdId(clientId: string): boolean {
  try {
    const u = new URL(clientId);
    return u.protocol === "https:" && u.pathname !== "/" && !u.hash && !u.username && !u.password;
  } catch {
    return false;
  }
}

const BLOCKED_SCHEMES = new Set(["javascript", "data", "file", "vbscript", "about", "blob", "ftp", "ws", "wss", "chrome", "view-source"]);

function isLoopbackHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

export function validRedirectUri(uri: string): boolean {
  let u: URL;
  try {
    u = new URL(uri);
  } catch {
    return false;
  }
  if (u.hash) return false;
  if (u.protocol === "https:") return true;
  if (u.protocol === "http:") return isLoopbackHost(u.hostname);
  const scheme = u.protocol.slice(0, -1);
  return /^[a-z][a-z0-9+.-]*$/.test(scheme) && !BLOCKED_SCHEMES.has(scheme);
}

export function redirectMatches(registered: string[], uri: string): boolean {
  if (registered.includes(uri)) return true;
  let u: URL;
  try {
    u = new URL(uri);
  } catch {
    return false;
  }
  if (u.protocol !== "http:" || !isLoopbackHost(u.hostname)) return false;
  return registered.some((r) => {
    try {
      const v = new URL(r);
      return v.protocol === "http:" && v.hostname === u.hostname && v.pathname === u.pathname && v.search === u.search;
    } catch {
      return false;
    }
  });
}

function sanitizeMetadata(raw: Record<string, unknown>): OAuthClientMetadata {
  const uris = raw.redirect_uris;
  if (!Array.isArray(uris) || uris.length === 0 || uris.length > 10 || !uris.every((u) => typeof u === "string" && validRedirectUri(u))) {
    throw new ClientError("redirect_uris must be 1 to 10 https, loopback or private-scheme URIs.");
  }
  const str = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : undefined);
  const httpsUrl = (v: unknown) => {
    const s = str(v, 512);
    try {
      return s && new URL(s).protocol === "https:" ? s : undefined;
    } catch {
      return undefined;
    }
  };
  return {
    redirect_uris: uris as string[],
    client_name: str(raw.client_name, 100),
    client_uri: httpsUrl(raw.client_uri),
    logo_uri: httpsUrl(raw.logo_uri),
  };
}

function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
  return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("ff");
}

async function fetchCimd(clientId: string): Promise<OAuthClientMetadata> {
  const u = new URL(clientId);
  const addrs = await lookup(u.hostname, { all: true }).catch(() => []);
  if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) throw new ClientError("Client metadata host isn't reachable.");
  const res = await fetch(clientId, {
    redirect: "manual",
    signal: AbortSignal.timeout(CIMD_TIMEOUT_MS),
    headers: { Accept: "application/json" },
  }).catch(() => null);
  if (!res || res.status !== 200) throw new ClientError("Couldn't fetch the client metadata document.");
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > CIMD_MAX_BYTES) throw new ClientError("Client metadata document is too large.");
  const reader = res.body?.getReader();
  if (!reader) throw new ClientError("Empty client metadata document.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > CIMD_MAX_BYTES) {
      await reader.cancel();
      throw new ClientError("Client metadata document is too large.");
    }
    chunks.push(value);
  }
  let doc: Record<string, unknown>;
  try {
    doc = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ClientError("Client metadata document isn't JSON.");
  }
  if (doc.client_id !== clientId) throw new ClientError("client_id in the metadata document doesn't match its URL.");
  if (doc.token_endpoint_auth_method && doc.token_endpoint_auth_method !== "none") {
    throw new ClientError("Only public clients (token_endpoint_auth_method none) are supported.");
  }
  return sanitizeMetadata(doc);
}

export async function resolveClient(clientId: string): Promise<ResolvedClient> {
  if (!clientId || clientId.length > 512) throw new ClientError("Missing client_id.");
  const { oauthClients } = await collections();
  const known = await oauthClients.findOne({ clientId, agentId: null });
  if (isCimdId(clientId)) {
    if (known && Date.now() - known.createdAt.getTime() < CIMD_FRESH_MS) {
      return { clientId, kind: "cimd", metadata: known.metadata };
    }
    const metadata = await fetchCimd(clientId);
    await oauthClients.updateOne(
      { clientId, agentId: null },
      { $set: { kind: "cimd", metadata, createdAt: new Date(), scopes: [] }, $setOnInsert: { _id: new ObjectId() } },
      { upsert: true },
    );
    return { clientId, kind: "cimd", metadata };
  }
  if (!known || known.kind !== "dcr") throw new ClientError("Unknown client_id. Register the client first.");
  return { clientId, kind: "dcr", metadata: known.metadata };
}

export async function registerClient(raw: Record<string, unknown>): Promise<OAuthClientDoc> {
  if (raw.token_endpoint_auth_method && raw.token_endpoint_auth_method !== "none") {
    throw new ClientError("Only public clients (token_endpoint_auth_method none) are supported.");
  }
  const grants = raw.grant_types;
  if (Array.isArray(grants) && grants.some((g) => g !== "authorization_code" && g !== "refresh_token")) {
    throw new ClientError("Only authorization_code and refresh_token grants are supported.");
  }
  const metadata = sanitizeMetadata(raw);
  const doc: OAuthClientDoc = {
    _id: new ObjectId(),
    clientId: `dcr_${randomBytes(16).toString("base64url")}`,
    kind: "dcr",
    metadata,
    agentId: null,
    scopes: [],
    createdAt: new Date(),
  };
  const { oauthClients } = await collections();
  await oauthClients.insertOne(doc);
  return doc;
}
