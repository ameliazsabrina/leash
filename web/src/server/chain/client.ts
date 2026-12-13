import "server-only";
import { createHash } from "node:crypto";
import { GnoJSONRPCProvider } from "@gnolang/gno-js-client";
import { TransactionEndpoint, Tx, type Tx as TxT } from "@gnolang/tm2-js-client";
import { env } from "@/server/env";

const globalForGno = globalThis as unknown as { leashGno?: Promise<GnoJSONRPCProvider> };

export const RPC_TIMEOUT_MS = 15_000;

// The message must contain "timeout": transfer.ts maps that to status "unknown", never "failed".
export class RpcTimeoutError extends Error {}

function withTimeout<T>(p: Promise<T>, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new RpcTimeoutError(`chain RPC timeout: ${what} took over ${RPC_TIMEOUT_MS / 1000}s`)), RPC_TIMEOUT_MS);
  });
  return Promise.race([p, limit]).finally(() => clearTimeout(timer));
}

// The gno client sets no request timeout, so one stalled RPC would hang a tool call forever.
// Every async provider method, including those the wallet calls while signing, gets a limit.
function timed(p: GnoJSONRPCProvider): GnoJSONRPCProvider {
  return new Proxy(p, {
    get(target, prop) {
      const value = Reflect.get(target, prop, target);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => {
        const out = value.apply(target, args);
        return out instanceof Promise ? withTimeout(out, String(prop)) : out;
      };
    },
  });
}

export function provider(): Promise<GnoJSONRPCProvider> {
  globalForGno.leashGno ??= withTimeout(GnoJSONRPCProvider.create(env().GNO_RPC_URL), "connect")
    .then(timed)
    .catch((e) => {
      globalForGno.leashGno = undefined;
      throw e;
    });
  return globalForGno.leashGno;
}

export function errorText(e: unknown): string {
  if (e && typeof e === "object") {
    const { log, message } = e as { log?: string; message?: string };
    return [message, log].filter(Boolean).join("\n");
  }
  return String(e);
}

export async function qeval(expr: string, pkgPath = env().LEASH_REALM_PATH): Promise<string> {
  const raw = await (await provider()).evaluateExpression(pkgPath, expr);
  const m = /^\((.*) (\w+)\)\s*$/s.exec(raw.trim());
  if (!m) throw new Error(`unexpected qeval output: ${raw.slice(0, 200)}`);
  return m[2] === "string" ? (JSON.parse(m[1]) as string) : m[1];
}

export interface RealmAllowance {
  owner: string;
  agent: string;
  token: string;
  perPeriod: string;
  periodSec: string;
  perTxCap: string;
  expiresAt: string;
  recipients: string[];
  spent: string;
  remaining: string;
  windowEnd: string;
}

export async function getAllowance(agent: string, tokenKey: string): Promise<RealmAllowance | null> {
  try {
    return JSON.parse(await qeval(`GetAllowance("${agent}", ${JSON.stringify(tokenKey)})`)) as RealmAllowance;
  } catch (e) {
    if (/ErrNoAllowance/.test(errorText(e))) return null;
    throw e;
  }
}

export async function getVaultBalance(owner: string, tokenKey: string): Promise<bigint> {
  return BigInt(await qeval(`GetBalance("${owner}", ${JSON.stringify(tokenKey)})`));
}

export async function getGasBalance(address: string): Promise<bigint> {
  return BigInt(await (await provider()).getBalance(address, "ugnot"));
}

export async function chainNow(): Promise<number> {
  const p = await provider();
  const block = await p.getBlock(await p.getBlockNumber());
  return Math.floor(new Date(block.block_meta.header.time).getTime() / 1000);
}

export function txHash(tx: TxT): string {
  return createHash("sha256").update(Tx.encode(tx).finish()).digest("hex").toUpperCase();
}

export type TxLookup =
  | { status: "confirmed"; height: number; gasUsed: number }
  | { status: "failed"; height: number; error: string }
  | { status: "not_found" };

export async function lookupTx(hash: string): Promise<TxLookup> {
  try {
    const r = await (await provider()).getTransaction(hash);
    const base = r.tx_result.ResponseBase;
    if (base.Error) return { status: "failed", height: Number(r.height), error: base.Log };
    return { status: "confirmed", height: Number(r.height), gasUsed: Number(r.tx_result.GasUsed) };
  } catch {
    return { status: "not_found" };
  }
}

export async function broadcastSync(tx: TxT): Promise<string> {
  const p = await provider();
  const encoded = Buffer.from(Tx.encode(tx).finish()).toString("base64");
  const r = await p.sendTransaction(encoded, TransactionEndpoint.BROADCAST_TX_SYNC);
  return r.hash;
}

export async function waitForTx(hash: string, timeoutMs: number): Promise<TxLookup> {
  const until = Date.now() + timeoutMs;
  for (;;) {
    const r = await lookupTx(hash);
    if (r.status !== "not_found" || Date.now() > until) return r;
    await new Promise((res) => setTimeout(res, 1000));
  }
}

export async function getWalletBalance(address: string, tokenKey: string): Promise<bigint> {
  if (tokenKey === "ugnot") return getGasBalance(address);
  const pkg = tokenKey.slice(0, tokenKey.lastIndexOf("."));
  return BigInt(await qeval(`BalanceOf("${address}")`, pkg));
}
