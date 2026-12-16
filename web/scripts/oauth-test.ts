import { createHash, randomBytes } from "node:crypto";
import { GnoWallet } from "@gnolang/gno-js-client";
import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { serializeSignDoc } from "@cosmjs/amino";
import { toBase64 } from "@cosmjs/encoding";
import { SIGN_IN_PURPOSE } from "@/lib/chain";
import { arbitrarySignDoc } from "@/server/auth/adena-sig";

const BASE = process.env.APP_URL ?? "http://localhost:3000";
const REDIRECT = "http://127.0.0.1:33418/callback";
let failed = 0;
const check = (name: string, cond: boolean, extra?: unknown) => {
  if (!cond) failed++;
  console.log(cond ? "PASS" : "FAIL", name, cond || extra === undefined ? "" : JSON.stringify(extra).slice(0, 300));
};

async function login(): Promise<string> {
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
  return (r.headers.get("set-cookie") ?? "").split(";")[0];
}

function pkce() {
  const verifier = randomBytes(32).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
}

async function mcpList(url: string, token: string): Promise<{ status: number; names: string[] }> {
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  const text = await r.text();
  return { status: r.status, names: [...text.matchAll(/"name":"([a-z_]+)"/g)].map((m) => m[1]) };
}

async function token(form: Record<string, string>) {
  const r = await fetch(`${BASE}/api/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form).toString(),
  });
  return { status: r.status, body: await r.json() };
}

async function main() {
  const owner = await login();
  const other = await login();
  const J = { "Content-Type": "application/json", Origin: BASE, Cookie: owner };
  const agent = await (await fetch(`${BASE}/api/agents`, { method: "POST", headers: J, body: JSON.stringify({ name: "oauth test" }) })).json();
  const agent2 = await (await fetch(`${BASE}/api/agents`, { method: "POST", headers: J, body: JSON.stringify({ name: "oauth test 2" }) })).json();
  const mcpUrl = `${BASE}/api/mcp/a/${agent.id}`;

  const unauth = await fetch(mcpUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  const www = unauth.headers.get("www-authenticate") ?? "";
  check("401 points to the per-agent metadata URL", unauth.status === 401 && www.includes(`resource_metadata="${BASE}/.well-known/oauth-protected-resource/api/mcp/a/${agent.id}"`), www);

  const prm = await (await fetch(`${BASE}/.well-known/oauth-protected-resource/api/mcp/a/${agent.id}`)).json();
  check("protected resource metadata names the resource and AS", prm.resource === mcpUrl && prm.authorization_servers?.[0] === BASE, prm);
  check("metadata for a non-agent path → 404", (await fetch(`${BASE}/.well-known/oauth-protected-resource/etc/passwd`)).status === 404);
  const as = await (await fetch(`${BASE}/.well-known/oauth-authorization-server`)).json();
  check("AS metadata: CIMD, DCR, S256", as.client_id_metadata_document_supported === true && as.registration_endpoint && as.code_challenge_methods_supported?.includes("S256"), as);

  const badReg = await fetch(`${BASE}/api/oauth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ redirect_uris: ["javascript:alert(1)"] }) });
  check("DCR refuses a javascript: redirect", badReg.status === 400);
  const httpReg = await fetch(`${BASE}/api/oauth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ redirect_uris: ["http://evil.example/cb"] }) });
  check("DCR refuses non-loopback http", httpReg.status === 400);
  const reg = await (await fetch(`${BASE}/api/oauth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_name: "Test Client", redirect_uris: [REDIRECT], token_endpoint_auth_method: "none" }),
  })).json();
  check("DCR registers a public client", typeof reg.client_id === "string" && reg.client_id.startsWith("dcr_"), reg);

  const authorizeQs = (p: { challenge: string }, over: Record<string, string> = {}) =>
    new URLSearchParams({
      response_type: "code",
      client_id: reg.client_id,
      redirect_uri: "http://127.0.0.1:51234/callback",
      code_challenge: p.challenge,
      code_challenge_method: "S256",
      state: "st4te",
      scope: "leash:read leash:transfer",
      resource: mcpUrl,
      ...over,
    });

  const noSession = await fetch(`${BASE}/oauth/authorize?${authorizeQs(pkce())}`, { redirect: "manual" });
  check("consent without session → sign-in", (noSession.headers.get("location") ?? "").startsWith("/sign-in?next=%2Foauth%2Fauthorize"), noSession.headers.get("location"));
  const page = await fetch(`${BASE}/oauth/authorize?${authorizeQs(pkce())}`, { headers: { Cookie: owner }, redirect: "manual" });
  const html = await page.text();
  check("consent page shows client, agent and scopes", page.status === 200 && html.includes("Test Client") && html.includes("oauth test") && html.includes("leash:transfer") && page.headers.get("x-frame-options") === "DENY", page.status);
  const readOnlyAsk = await (await fetch(`${BASE}/oauth/authorize?${authorizeQs(pkce(), { scope: "leash:read" })}`, { headers: { Cookie: owner }, redirect: "manual" })).text();
  check("consent offers every scope even when the client asks for leash:read only", readOnlyAsk.includes('value="leash:transfer"') && readOnlyAsk.includes('value="leash:approval"'));
  const notMine = await fetch(`${BASE}/oauth/authorize?${authorizeQs(pkce())}`, { headers: { Cookie: other }, redirect: "manual" });
  check("another owner can't approve this agent", (await notMine.text()).includes("isn&#x27;t yours"));
  const badRedirect = await fetch(`${BASE}/oauth/authorize?${authorizeQs(pkce(), { redirect_uri: "https://evil.example/cb" })}`, { headers: { Cookie: owner }, redirect: "manual" });
  check("unregistered redirect_uri → error page, no redirect", badRedirect.status === 200 && !badRedirect.headers.get("location") && (await badRedirect.text()).includes("redirect address"));
  const ssrf = await fetch(`${BASE}/oauth/authorize?${authorizeQs(pkce(), { client_id: "https://localhost/client.json" })}`, { headers: { Cookie: owner }, redirect: "manual" });
  check("CIMD on a private host is refused", (await ssrf.text()).includes("reachable"));

  async function approve(p: { challenge: string }, grants: string[], decision = "approve", cookie = owner) {
    const form = new URLSearchParams(authorizeQs(p));
    form.set("decision", decision);
    for (const g of grants) form.append("grant", g);
    const r = await fetch(`${BASE}/api/oauth/authorize`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: BASE, Cookie: cookie },
      body: form.toString(),
      redirect: "manual",
    });
    return { status: r.status, location: new URL(r.headers.get("location") ?? "http://x/") };
  }

  const csrf = await fetch(`${BASE}/api/oauth/authorize`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: "https://evil.example", Cookie: owner }, body: authorizeQs(pkce()).toString() + "&decision=approve", redirect: "manual" });
  check("approve from another origin → 403", csrf.status === 403);
  const denied = await approve(pkce(), [], "deny");
  check("deny → access_denied with state", denied.location.searchParams.get("error") === "access_denied" && denied.location.searchParams.get("state") === "st4te");

  const p1 = pkce();
  const a1 = await approve(p1, []);
  const code1 = a1.location.searchParams.get("code") ?? "";
  check("approve → 303 to redirect with code, state, iss", a1.status === 303 && !!code1 && a1.location.searchParams.get("iss") === BASE && a1.location.port === "51234");
  const wrongVerifier = await token({ grant_type: "authorization_code", code: code1, client_id: reg.client_id, redirect_uri: "http://127.0.0.1:51234/callback", code_verifier: pkce().verifier, resource: mcpUrl });
  check("wrong PKCE verifier → invalid_grant", wrongVerifier.status === 400 && wrongVerifier.body.error === "invalid_grant", wrongVerifier.body);
  const reused = await token({ grant_type: "authorization_code", code: code1, client_id: reg.client_id, redirect_uri: "http://127.0.0.1:51234/callback", code_verifier: p1.verifier, resource: mcpUrl });
  check("reused code → invalid_grant", reused.body.error === "invalid_grant", reused.body);

  const p2 = pkce();
  const code2 = (await approve(p2, [])).location.searchParams.get("code") ?? "";
  const wrongRedirect = await token({ grant_type: "authorization_code", code: code2, client_id: reg.client_id, redirect_uri: "http://127.0.0.1:9/callback", code_verifier: p2.verifier });
  check("redirect_uri mismatch → invalid_grant", wrongRedirect.body.error === "invalid_grant", wrongRedirect.body);

  const p3 = pkce();
  const code3 = (await approve(p3, [])).location.searchParams.get("code") ?? "";
  const t1 = await token({ grant_type: "authorization_code", code: code3, client_id: reg.client_id, redirect_uri: "http://127.0.0.1:51234/callback", code_verifier: p3.verifier, resource: mcpUrl });
  check("code → access + refresh token", t1.status === 200 && t1.body.access_token?.startsWith("lsa_") && t1.body.expires_in === 3600 && t1.body.scope === "leash:read", t1.body);

  const listed = await mcpList(mcpUrl, t1.body.access_token);
  check("read-only grant lists tools without transfer", listed.status === 200 && listed.names.includes("get_allowance") && !listed.names.includes("transfer"), listed);
  const otherAgent = await mcpList(`${BASE}/api/mcp/a/${agent2.id}`, t1.body.access_token);
  check("token on another agent's URL → 401", otherAgent.status === 401);

  const r1 = await token({ grant_type: "refresh_token", refresh_token: t1.body.refresh_token, client_id: reg.client_id });
  check("refresh → new pair", r1.status === 200 && r1.body.refresh_token !== t1.body.refresh_token, r1.body);
  const r1again = await token({ grant_type: "refresh_token", refresh_token: t1.body.refresh_token, client_id: reg.client_id });
  check("reused refresh token → invalid_grant", r1again.body.error === "invalid_grant", r1again.body);
  check("reuse revokes the newer tokens too", (await mcpList(mcpUrl, r1.body.access_token)).status === 401);

  const p4 = pkce();
  const code4 = (await approve(p4, ["leash:transfer"])).location.searchParams.get("code") ?? "";
  const t4 = await token({ grant_type: "authorization_code", code: code4, client_id: reg.client_id, redirect_uri: "http://127.0.0.1:51234/callback", code_verifier: p4.verifier });
  const full = await mcpList(mcpUrl, t4.body.access_token);
  check("transfer grant lists transfer", full.names.includes("transfer"), full);

  const conns = await fetch(`${BASE}/agents/${agent.id}`, { headers: { Cookie: owner } }).then((r) => r.text());
  check("agent page lists the connected client", conns.includes("Test Client"));
  const { MongoClient, ObjectId } = await import("mongodb");
  const mc = await new MongoClient(process.env.MONGODB_URI!).connect();
  const grant = await mc.db(process.env.MONGODB_DB).collection("oauthClients").findOne({ clientId: reg.client_id, agentId: new ObjectId(agent.id) });
  await mc.close();
  const del = await fetch(`${BASE}/api/agents/${agent.id}/connections/${grant?._id}?kind=oauth`, { method: "DELETE", headers: { Origin: BASE, Cookie: owner } });
  check("owner revokes the client", del.status === 204);
  check("revoked client's token → 401", (await mcpList(mcpUrl, t4.body.access_token)).status === 401);
  const afterRevoke = await token({ grant_type: "refresh_token", refresh_token: t4.body.refresh_token, client_id: reg.client_id });
  check("revoked client can't refresh", afterRevoke.body.error === "invalid_grant", afterRevoke.body);

  console.log(failed ? `\n${failed} failed` : "\nAll checks passed.");
  process.exit(failed ? 1 : 0);
}

main();
