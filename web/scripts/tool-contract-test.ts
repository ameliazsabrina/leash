import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    agent: { type: "string", default: "shopper" },
    url: { type: "string", default: "http://localhost:3000" },
  },
});

interface AgentEntry {
  agentId: string;
  agentAddress: string;
  owner: string;
  token: string;
  readOnlyToken: string;
}
const entry = (JSON.parse(readFileSync(".leash-agents.local.json", "utf8")) as Record<string, AgentEntry>)[values.agent!];
if (!entry) throw new Error(`no agent "${values.agent}" in .leash-agents.local.json`);
const endpoint = `${values.url}/api/mcp/a/${entry.agentId}`;

let rpcId = 0;
async function rpc(method: string, params: unknown, token = entry.token, url = endpoint) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2025-06-18",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method, params }),
  });
  const text = await res.text();
  if (!res.ok) return { httpStatus: res.status, body: text };
  const json = text.trimStart().startsWith("{")
    ? JSON.parse(text)
    : JSON.parse(text.split("\n").filter((l) => l.startsWith("data:")).pop()!.slice(5));
  if (json.error) throw new Error(`${method}: ${JSON.stringify(json.error)}`);
  return { httpStatus: res.status, result: json.result };
}

async function call(name: string, args: Record<string, unknown> = {}, token?: string): Promise<any> {
  const r = await rpc("tools/call", { name, arguments: args }, token);
  if (!r.result) throw new Error(`${name}: HTTP ${r.httpStatus} ${r.body}`);
  if (r.result.isError) throw new Error(`${name}: tool error ${JSON.stringify(r.result.content)}`);
  const out = r.result.structuredContent ?? JSON.parse(r.result.content[0].text);
  if (out.refusal?.code === "RATE_LIMITED") {
    await new Promise((done) => setTimeout(done, Math.max(0, Date.parse(out.refusal.retry_after) - Date.now()) + 1000));
    return call(name, args, token);
  }
  return out;
}

let failed = 0;
function check(label: string, ok: boolean, detail?: unknown) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${!ok && detail !== undefined ? `\n      ${JSON.stringify(detail)}` : ""}`);
  if (!ok) failed++;
}

async function main() {
  console.log(`MCP ${endpoint}\n`);

  const noAuth = await rpc("tools/list", {}, "");
  check("no token → 401", noAuth.httpStatus === 401, noAuth);
  const wrongAgent = await rpc("tools/list", {}, entry.token, `${values.url}/api/mcp/a/000000000000000000000000`);
  check("token on another agent's URL → 401", wrongAgent.httpStatus === 401, wrongAgent);

  const init = await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "leash-tool-contract-test", version: "0" },
  });
  check("initialize carries instructions", typeof init.result?.instructions === "string" && init.result.instructions.includes("spendable_now"), init.result);

  const full = (await rpc("tools/list", {})).result.tools.map((t: { name: string }) => t.name).sort();
  check("full token lists the must-ship tools", ["get_activity", "get_allowance", "get_balance", "get_transaction_status", "list_tokens", "transfer", "whoami"].every((n) => full.includes(n)), full);
  const ro = (await rpc("tools/list", {}, entry.readOnlyToken)).result.tools.map((t: { name: string }) => t.name);
  check("read-only token does not list transfer", !ro.includes("transfer") && ro.includes("get_allowance"), ro);

  const who = await call("whoami");
  check("whoami: address and owner", who.agent.address === entry.agentAddress && who.owner === entry.owner, who);
  const tokens = await call("list_tokens");
  check("list_tokens: GNOT", tokens.tokens.some((t: { symbol: string }) => t.symbol === "GNOT"), tokens);
  const bal0 = await call("get_balance", { token: "GNOT" });
  check("get_balance: vault and gas", typeof bal0.vault?.[0]?.amount_base === "string" && typeof bal0.gas?.amount === "string", bal0);
  const al0 = await call("get_allowance", { token: "GNOT" });
  const a0 = al0.allowances?.[0];
  check("get_allowance: GNOT allowance present", !!a0, al0);
  if (!a0) return;
  const merchant: string = a0.recipients[0];
  check("allowance has one recipient (the merchant)", typeof merchant === "string", a0);

  const badAddr = await call("transfer", { token: "GNOT", to: "g1notanaddress", amount: "0.01" });
  check("bad address → INVALID_INPUT", badAddr.refusal?.code === "INVALID_INPUT", badAddr);
  const badAmt = await call("transfer", { token: "GNOT", to: merchant, amount: "0.0000001" });
  check("too many decimals → INVALID_INPUT", badAmt.refusal?.code === "INVALID_INPUT", badAmt);
  const badTok = await call("transfer", { token: "DOGE", to: merchant, amount: "1" });
  check("unknown token → INVALID_INPUT", badTok.refusal?.code === "INVALID_INPUT", badTok);

  const gasBefore = (await call("get_balance", { token: "GNOT" })).gas.amount;
  const overCap = await call("transfer", { token: "GNOT", to: merchant, amount: "0.06", memo: "test: over cap" });
  check("over per-transfer cap → ErrOverTxCap", overCap.status === "refused" && overCap.refusal?.code === "ErrOverTxCap" && !overCap.tx_hash, overCap);
  const notListed = await call("transfer", { token: "GNOT", to: entry.owner, amount: "0.01", memo: "test: recipient" });
  check("recipient not on allowlist → ErrRecipient", notListed.refusal?.code === "ErrRecipient", notListed);
  const gasAfter = (await call("get_balance", { token: "GNOT" })).gas.amount;
  check("refusals cost no gas (simulated, never signed for broadcast)", gasBefore === gasAfter, { gasBefore, gasAfter });

  const key = `test-${Date.now()}`;
  let hash: string | undefined;
  if (Number(a0.remaining) >= 0.01) {
    const ok = await call("transfer", { token: "GNOT", to: merchant, amount: "0.01", memo: "test: happy path", idempotency_key: key });
    check("transfer 0.01 GNOT → confirmed", ok.status === "confirmed" && /^[0-9A-F]{64}$/.test(ok.tx_hash), ok);
    hash = ok.tx_hash;
    const again = await call("transfer", { token: "GNOT", to: merchant, amount: "0.01", memo: "test: happy path", idempotency_key: key });
    check("same idempotency key → same result, no second tx", again.replayed === true && again.tx_hash === hash, again);
    const act = await call("get_activity", { limit: 50 });
    const withHash = act.activity.filter((r: { tx_hash?: string }) => r.tx_hash === hash);
    check("get_activity: one entry for that payment", withHash.length === 1, act);
    if (hash) {
      const st = await call("get_transaction_status", { tx_hash: hash });
      check("get_transaction_status: confirmed", st.status === "confirmed", st);
      const byKey = await call("get_transaction_status", { idempotency_key: key });
      check("get_transaction_status by idempotency key", byKey.status === "confirmed" && byKey.tx_hash === hash, byKey);
    }
  } else {
    console.log("SKIP  happy path: today's window is used up; rerun after it resets");
  }

  for (let i = 0; i < 3; i++) {
    const a = (await call("get_allowance", { token: "GNOT" })).allowances[0];
    if (Number(a.remaining) < 0.05) break;
    const fill = await call("transfer", { token: "GNOT", to: merchant, amount: "0.05", memo: "test: fill window" });
    check("fill window with 0.05 GNOT", fill.status === "confirmed", fill);
  }
  const over = await call("transfer", { token: "GNOT", to: merchant, amount: "0.05", memo: "test: over limit" });
  check("over period limit → ErrOverLimit with retry_after", over.refusal?.code === "ErrOverLimit" && over.refusal.retryable && !!over.refusal.retry_after, over);

  console.log(`\n${failed === 0 ? "All checks passed." : `${failed} check(s) failed.`}`);
}

main()
  .then(() => process.exit(failed ? 1 : 0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
