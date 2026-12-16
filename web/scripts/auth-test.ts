import { GnoWallet } from "@gnolang/gno-js-client";
import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { serializeSignDoc } from "@cosmjs/amino";
import { toBase64 } from "@cosmjs/encoding";
import { SIGN_IN_PURPOSE } from "@/lib/chain";
import { arbitrarySignDoc } from "@/server/auth/adena-sig";

const BASE = "http://localhost:3000";
const H = { "Content-Type": "application/json", Origin: BASE };

async function post(path: string, body: unknown, headers: Record<string, string> = H) {
  return fetch(BASE + path, { method: "POST", headers, body: JSON.stringify(body), redirect: "manual" });
}

async function main() {
  const w = await GnoWallet.createRandom({ addressPrefix: "g" });
  const address = await w.getAddress();
  const priv = await w.getSigner().getPrivateKey();
  const pub = Secp256k1.compressPubkey((await Secp256k1.makeKeypair(priv)).pubkey);
  const sign = async (data: string, { chain = "onyx-1", origin = BASE, purpose = SIGN_IN_PURPOSE } = {}) => {
    const doc = arbitrarySignDoc({ chainId: chain, signer: address, data, origin, purpose });
    const sig = await Secp256k1.createSignature(sha256(serializeSignDoc(doc)), priv);
    return { signed: doc, signature: { pubKey: { typeUrl: "/tm.PubKeySecp256k1", value: toBase64(pub) }, signature: toBase64(sig.toFixedLength().slice(0, 64)) } };
  };
  const check = (name: string, cond: boolean) => console.log(cond ? "PASS" : "FAIL", name);

  check("nonce: bad origin 403", (await post("/api/auth/nonce", { address }, { "Content-Type": "application/json", Origin: "https://evil.example" })).status === 403);
  check("nonce: bad address 400", (await post("/api/auth/nonce", { address: "g1nope" })).status === 400);

  const n1 = await (await post("/api/auth/nonce", { address })).json();
  check("verify: wrong chain 401", (await post("/api/auth/verify", { address, nonce: n1.nonce, proof: await sign(n1.message, { chain: "gnoland1" }) })).status === 401);
  check("verify: nonce burned after a failure", (await post("/api/auth/verify", { address, nonce: n1.nonce, proof: await sign(n1.message) })).status === 401);

  const n2 = await (await post("/api/auth/nonce", { address })).json();
  check("verify: tampered message 401", (await post("/api/auth/verify", { address, nonce: n2.nonce, proof: await sign(n2.message + " ") })).status === 401);

  const n4 = await (await post("/api/auth/nonce", { address })).json();
  check("verify: other site's origin 401", (await post("/api/auth/verify", { address, nonce: n4.nonce, proof: await sign(n4.message, { origin: "https://evil.example" }) })).status === 401);
  const n5 = await (await post("/api/auth/nonce", { address })).json();
  check("verify: other purpose 401", (await post("/api/auth/verify", { address, nonce: n5.nonce, proof: await sign(n5.message, { purpose: "auth/Other" }) })).status === 401);

  const n3 = await (await post("/api/auth/nonce", { address })).json();
  const proof = await sign(n3.message);
  const ok = await post("/api/auth/verify", { address, nonce: n3.nonce, proof });
  const cookie = (ok.headers.get("set-cookie") ?? "").split(";")[0];
  check("verify: good signature 200 + httpOnly cookie", ok.status === 200 && /HttpOnly/i.test(ok.headers.get("set-cookie") ?? ""));
  check("verify: reused nonce 401", (await post("/api/auth/verify", { address, nonce: n3.nonce, proof })).status === 401);

  const page = await fetch(BASE + "/vault", { headers: { Cookie: cookie }, redirect: "manual" });
  check("proxy: valid cookie passes", !(page.status >= 300 && page.status < 400 && (page.headers.get("location") ?? "").includes("/sign-in")));
  const [p, s] = cookie.split("=")[1].split(".");
  const forged = Buffer.from(JSON.stringify({ address: "g1tmzs8crndqeaedle67tmr929z9ze2u25d2t9vu", exp: 9e9 })).toString("base64url");
  const bad = await fetch(BASE + "/vault", { headers: { Cookie: `leash_session=${forged}.${s}` }, redirect: "manual" });
  check("proxy: tampered cookie → /sign-in", (bad.headers.get("location") ?? "").includes("/sign-in?next=%2Fvault"));
  void p;
  const none = await fetch(BASE + "/agents/abc", { redirect: "manual" });
  check("proxy: no cookie → /sign-in", (none.headers.get("location") ?? "").includes("/sign-in?next=%2Fagents%2Fabc"));
  const out = await fetch(BASE + "/api/auth/logout", { method: "POST", headers: { Origin: BASE, Cookie: cookie } });
  check("logout clears cookie", out.status === 204 && /leash_session=;|Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(out.headers.get("set-cookie") ?? ""));
}
main().then(() => process.exit(0));
