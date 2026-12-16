"use client";

import { chainId, realmAddress, realmPath, SIGN_IN_PURPOSE } from "@/lib/chain";

interface AdenaResponse<D> {
  code: number;
  status: "success" | "failure";
  type: string;
  message: string;
  data: D;
}

interface Account {
  address: string;
  chainId: string;
  coins: string;
}

export interface ArbitraryProof {
  signed: unknown;
  signature: { pubKey: { typeUrl: string; value: string }; signature: string };
}

interface TxResult {
  hash: string;
  height: string;
  check_tx?: { ResponseBase?: { Error?: unknown; Log?: string } };
  deliver_tx?: { ResponseBase?: { Error?: unknown; Log?: string } };
}

type Message =
  | { type: "/vm.m_call"; value: { caller: string; send: string; max_deposit: string; pkg_path: string; func: string; args: string[] } }
  | { type: "/bank.MsgSend"; value: { from_address: string; to_address: string; amount: string } };

interface AdenaWallet {
  AddEstablish(name: string): Promise<AdenaResponse<unknown>>;
  GetAccount(): Promise<AdenaResponse<Account>>;
  SwitchNetwork?(chainId: string): Promise<AdenaResponse<unknown>>;
  SignArbitrary?(p: { signer: string; data: string; purpose: string }): Promise<AdenaResponse<ArbitraryProof>>;
  DoContract(p: { messages: Message[]; gasFee: number; gasWanted: number; memo?: string }): Promise<AdenaResponse<TxResult>>;
}

declare global {
  interface Window {
    adena?: AdenaWallet;
  }
}

export class AdenaError extends Error {}

const GAS_FEE = 1_000_000;
const GAS_WANTED = 20_000_000;

function wallet(): AdenaWallet {
  if (typeof window === "undefined" || !window.adena) {
    throw new AdenaError("Adena isn't installed in this browser. Install it from adena.app, then reload.");
  }
  return window.adena;
}

export function hasAdena(): boolean {
  return typeof window !== "undefined" && !!window.adena;
}

function ok<D>(r: AdenaResponse<D>, what: string): D {
  if (r.status === "success") return r.data;
  if (r.type === "TRANSACTION_REJECTED" || r.type === "SIGN_REJECTED" || r.code === 4000) {
    throw new AdenaError(`You rejected the ${what} in Adena.`);
  }
  if (r.type === "WALLET_LOCKED") throw new AdenaError("Adena is locked. Unlock it and try again.");
  // Adena checks its network's RPC before connecting, switching or signing, and reports a failed check this way.
  if (r.type === "NETWORK_TIMEOUT") {
    throw new AdenaError(
      `Adena couldn't reach the ${chainId} network: its RPC didn't answer a health check. Wait a few seconds and try again. If it keeps failing, change the RPC for ${chainId} in Adena's network settings.`,
    );
  }
  // INVALID_FORMAT's message is generic; the reason, when Adena gives one, is in data.error.
  const reason = (r.data as { error?: unknown } | null | undefined)?.error;
  if (r.type === "INVALID_FORMAT" && typeof reason === "string" && reason) {
    throw new AdenaError(`Adena refused the ${what}: ${reason}.`);
  }
  throw new AdenaError(r.message || `Adena couldn't complete the ${what}.`);
}

export async function connect(): Promise<string> {
  const w = wallet();
  const est = await w.AddEstablish("Leash");
  if (est.status !== "success" && est.type !== "ALREADY_CONNECTED") {
    if (est.type === "CONNECTION_REJECTED" || est.code === 4000) {
      throw new AdenaError("You declined the connection in Adena. Click Connect Adena again and approve it.");
    }
    ok(est, "connection");
  }
  let acct = ok(await w.GetAccount(), "connection");
  if (acct.chainId !== chainId && w.SwitchNetwork) {
    const sw = await w.SwitchNetwork(chainId);
    if (sw.type === "UNADDED_NETWORK") {
      throw new AdenaError(`Adena doesn't have the ${chainId} network. Add it in Adena's network settings and try again.`);
    }
    ok(sw, "network switch");
    acct = ok(await w.GetAccount(), "connection");
  }
  if (acct.chainId !== chainId) {
    throw new AdenaError(`Adena is on ${acct.chainId}. Switch it to ${chainId} and try again.`);
  }
  return acct.address;
}

export async function account(): Promise<Account> {
  return ok(await wallet().GetAccount(), "account read");
}

export async function signArbitrary(signer: string, data: string): Promise<ArbitraryProof> {
  const w = wallet();
  if (!w.SignArbitrary) throw new AdenaError("This Adena version can't sign messages. Update Adena and try again.");
  const proof = ok(await w.SignArbitrary({ signer, data, purpose: SIGN_IN_PURPOSE }), "sign-in");
  // Older versions ignore purpose and sign a document without an origin, which the server refuses.
  const signed = proof.signed as { msgs?: { value?: { origin?: unknown } }[] } | null | undefined;
  if (signed?.msgs?.[0]?.value?.origin === undefined) {
    throw new AdenaError("This Adena version signs in an older format. Update Adena and try again.");
  }
  return proof;
}

function txOk(data: TxResult): string {
  const err = data.check_tx?.ResponseBase?.Error ?? data.deliver_tx?.ResponseBase?.Error;
  if (err) {
    const log = data.deliver_tx?.ResponseBase?.Log || data.check_tx?.ResponseBase?.Log || "";
    throw new AdenaError(realmErrorText(log));
  }
  return data.hash;
}

function realmErrorText(log: string): string {
  const code = /Err[A-Z][A-Za-z]+/.exec(log)?.[0];
  return code ? `The realm refused: ${code}.` : log.split("\n")[0] || "The transaction failed.";
}

async function send(messages: Message[], what: string): Promise<string> {
  return txOk(ok(await wallet().DoContract({ messages, gasFee: GAS_FEE, gasWanted: GAS_WANTED }), what));
}

export async function callRealm(caller: string, func: string, args: string[], sendCoins = ""): Promise<string> {
  return send(
    [{ type: "/vm.m_call", value: { caller, send: sendCoins, max_deposit: "", pkg_path: realmPath, func, args } }],
    "transaction",
  );
}

export const deposit = (caller: string, ugnot: bigint) => callRealm(caller, "Deposit", [], `${ugnot}ugnot`);
export const withdraw = (caller: string, ugnot: bigint) => callRealm(caller, "Withdraw", [ugnot.toString()]);
export const withdrawToken = (caller: string, tokenKey: string, amount: bigint) =>
  callRealm(caller, "WithdrawToken", [tokenKey, amount.toString()]);

export async function depositToken(caller: string, tokenKey: string, amount: bigint): Promise<string> {
  const pkg = tokenKey.slice(0, tokenKey.lastIndexOf("."));
  return send(
    [
      {
        type: "/vm.m_call",
        value: { caller, send: "", max_deposit: "", pkg_path: pkg, func: "Approve", args: [realmAddress, amount.toString()] },
      },
      {
        type: "/vm.m_call",
        value: { caller, send: "", max_deposit: "", pkg_path: realmPath, func: "DepositToken", args: [tokenKey, amount.toString()] },
      },
    ],
    "deposit",
  );
}

const FAUCET_COOLDOWN = "You've claimed lshUSD in the last 24 hours. Try again tomorrow.";

export async function claimFaucet(caller: string, tokenKey: string): Promise<string> {
  const pkg = tokenKey.slice(0, tokenKey.lastIndexOf("."));
  const r = await wallet().DoContract({
    messages: [{ type: "/vm.m_call", value: { caller, send: "", max_deposit: "", pkg_path: pkg, func: "Faucet", args: [] } }],
    gasFee: GAS_FEE,
    gasWanted: GAS_WANTED,
  });
  const logs = [r.message, r.data?.check_tx?.ResponseBase?.Log, r.data?.deliver_tx?.ResponseBase?.Log].join("\n");
  if (logs.includes("already claimed")) throw new AdenaError(FAUCET_COOLDOWN);
  return txOk(ok(r, "claim"));
}

export interface AllowanceArgs {
  agent: string;
  tokenKey: string;
  perPeriod: bigint;
  periodSec: number;
  perTxCap: bigint;
  expiresAt: number;
  recipients: string[];
}

export const setAllowance = (caller: string, a: AllowanceArgs) =>
  callRealm(caller, "SetAllowance", [
    a.agent,
    a.tokenKey,
    a.perPeriod.toString(),
    String(a.periodSec),
    a.perTxCap.toString(),
    String(a.expiresAt),
    a.recipients.join(","),
  ]);

export const revoke = (caller: string, agent: string, tokenKey: string) => callRealm(caller, "Revoke", [agent, tokenKey]);
export const revokeAll = (caller: string, agent: string) => callRealm(caller, "RevokeAll", [agent]);

export const sendGnot = (from: string, to: string, ugnot: bigint) =>
  send([{ type: "/bank.MsgSend", value: { from_address: from, to_address: to, amount: `${ugnot}ugnot` } }], "transfer");
