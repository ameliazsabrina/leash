// Rate limits and the refusal-streak auto-pause (docs/ai-agents.md §8). Needs the app running on
// APP_URL with the same MONGODB_URI and MONGODB_DB. Takes 2 to 3 minutes and spends nothing:
// the agent has no gas, so every payment is refused with LOW_GAS.
import { GnoWallet } from "@gnolang/gno-js-client";
import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { serializeSignDoc } from "@cosmjs/amino";
import { toBase64 } from "@cosmjs/encoding";
import { MongoClient, ObjectId } from "mongodb";
import { SIGN_IN_PURPOSE } from "@/lib/chain";
import { arbitrarySignDoc } from "@/server/auth/adena-sig";

const BASE = process.env.APP_URL ?? "http://localhost:3000";
let failed = 0;
const check = (name: string, cond: boolean, extra?: unknown) => {
  if (!cond) failed++;
  console.log(cond ? "PASS" : "FAIL", name, cond || extra === undefined ? "" : JSON.stringify(extra).slice(0, 300));
};

async function login(): Promise<{ address: string; cookie: string }> {
  const w = await GnoWallet.createRandom({ addressPrefix: "g" });
  const address = await w.getAddress();
  const priv = await w.getSigner().getPrivateKey();
  const pub = Secp256k1.compressPubkey((await Secp256k1.makeKeypair(priv)).pubkey);
  const H = { "Content-Type": "application/json", Origin: BASE };
  const n = await (await fetch(`${BASE}/api/auth/nonce`, { method: "POST", headers: H, body: JSON.stringify({ address }) })).json();
  const doc = arbitrarySignDoc({
    chainId: process.env.GNO_CHAIN_ID ?? "onyx-1",
    signer: address,
    data: n.message,
    origin: new URL(BASE).origin,
    purpose: SIGN_IN_PURPOSE,
  });
  const sig = await Secp256k1.createSignature(sha256(serializeSignDoc(doc)), priv);
  const proof = { signed: doc, signature: { pubKey: { typeUrl: "/tm.PubKeySecp256k1", value: toBase64(pub) }, signature: toBase64(sig.toFixedLength().slice(0, 64)) } };
  const r = await fetch(`${BASE}/api/auth/verify`, { method: "POST", headers: H, body: JSON.stringify({ address, nonce: n.nonce, proof }) });
  return { address, cookie: (r.headers.get("set-cookie") ?? "").split(";")[0] };
}

const nextMinute = () => new Promise((done) => setTimeout(done, 60_000 - (Date.now() % 60_000) + 500));

async function main() {
  const { address, cookie } = await login();
  const api = async (path: string, body: object) => {
    const r = await fetch(`${BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE, Cookie: cookie }, body: JSON.stringify(body) });
    return r.json();
  };
  const mongo = await new MongoClient(process.env.MONGODB_URI!).connect();
  const agents = mongo.db(process.env.MONGODB_DB).collection("agents");
  const makeAgent = async (name: string) => {
    const { id } = await api("/api/agents", { name, tokenKey: "ugnot" });
    const { token } = await api(`/api/agents/${id}/tokens`, {});
    // Stands in for the owner signing SetAllowance, which needs a funded wallet.
    await agents.updateOne({ _id: new ObjectId(id as string) }, { $set: { status: "active" }, $addToSet: { tokenKeys: "ugnot" } as never });
    const call = async (tool: string, args: object = {}) => {
      const r = await fetch(`${BASE}/api/mcp/a/${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: args } }),
      });
      const text = await r.text();
      const json = JSON.parse(text.split("\n").filter((l) => l.startsWith("data:")).pop()?.slice(5) ?? text);
      return json.result?.structuredContent ?? json;
    };
    let n = 0;
    const pay = () => call("transfer", { token: "GNOT", to: address, amount: `0.${String(++n).padStart(3, "0")}` });
    const doc = () => agents.findOne({ _id: new ObjectId(id as string) });
    return { id: id as string, call, pay, doc };
  };

  const a = await makeAgent("limits one");
  const b = await makeAgent("limits two");

  await nextMinute();
  for (let i = 1; i <= 4; i++) await a.pay();
  check("4 refusals: still active", (await a.doc())?.status === "active");
  const fifth = await a.pay();
  const paused = await a.doc();
  check("5th refusal returns its own reason", fifth.refusal?.code === "LOW_GAS", fifth);
  check("5th refusal pauses the agent", paused?.status === "paused" && paused.pausedReason === "refusal_streak", paused?.status);
  const sixth = await a.pay();
  check("next payment → AGENT_PAUSED, says why", sixth.refusal?.code === "AGENT_PAUSED" && /5 refused payments/.test(sixth.refusal.message), sixth);
  const seventh = await a.pay();
  const wait = Date.parse(seventh.refusal?.retry_after) - Date.now();
  check("7th transfer in a minute → RATE_LIMITED with retry_after", seventh.refusal?.code === "RATE_LIMITED" && seventh.refusal.retryable && wait > 0 && wait <= 60_000, seventh);
  check("reads still work while paused", (await a.call("whoami")).agent?.status === "paused");
  const page = await (await fetch(`${BASE}/agents/${a.id}`, { headers: { Cookie: cookie } })).text();
  check("agent page explains the pause", page.includes("Paused after 5 refused payments"));

  await api(`/api/agents/${a.id}/status`, { action: "resume" });
  await nextMinute();
  await a.pay();
  check("after resume, 1 refusal doesn't pause again", (await a.doc())?.status === "active");
  for (let i = 0; i < 4; i++) await a.pay();
  check("after resume, 5 new refusals do", (await a.doc())?.status === "paused");

  await nextMinute();
  const burst = await Promise.all(Array.from({ length: 35 }, () => b.call("list_tokens")));
  const limited = burst.filter((r) => r.refusal?.code === "RATE_LIMITED").length;
  check("35 parallel calls: exactly 30 pass", limited === 5 && burst.filter((r) => r.tokens).length === 30, { limited });
  check("another agent isn't affected", !!(await a.call("list_tokens")).tokens);
  await nextMinute();
  check("calls work again in the next minute", !!(await b.call("list_tokens")).tokens);

  await mongo.close();
  console.log(failed ? `\n${failed} failed` : "\nAll checks passed.");
  process.exit(failed ? 1 : 0);
}

main();
