import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { ObjectId } from "mongodb";
import { GnoWallet } from "@gnolang/gno-js-client";
import { issueBearerToken } from "@/server/auth/bearer";
import { isGnoAddress } from "@/server/chain/address";
import { findToken } from "@/server/chain/tokens";
import { encryptKey } from "@/server/crypto/keys";
import { collections } from "@/server/db/collections";
import { env } from "@/server/env";

const OUT = ".leash-agents.local.json";

const { values } = parseArgs({
  options: {
    owner: { type: "string" },
    name: { type: "string", default: "shopper" },
    tokens: { type: "string", default: "ugnot,lshusd" },
  },
});

async function main() {
  const owner = values.owner ?? "";
  if (!isGnoAddress(owner)) throw new Error("--owner must be the owner's g1... address");
  const tokenKeys = values.tokens!.split(",").map((s) => {
    const t = findToken(s.trim());
    if (!t) throw new Error(`unknown token ${s}`);
    return t.key;
  });

  const wallet = await GnoWallet.createRandom({ addressPrefix: "g" });
  const agentAddress = await wallet.getAddress();
  const privateKey = await wallet.getSigner().getPrivateKey();
  const key = encryptKey(privateKey, agentAddress);
  privateKey.fill(0);

  const { agents } = await collections();
  const agentId = new ObjectId();
  await agents.insertOne({
    _id: agentId,
    ownerAddress: owner,
    name: values.name!,
    agentAddress,
    key,
    tokenKeys,
    status: "created",
    createdAt: new Date(),
  });
  const full = await issueBearerToken(agentId);
  const readOnly = await issueBearerToken(agentId, ["leash:read"]);

  const store: Record<string, unknown> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  store[values.name!] = { agentId: agentId.toHexString(), agentAddress, owner, token: full, readOnlyToken: readOnly };
  writeFileSync(OUT, JSON.stringify(store, null, 2) + "\n", { mode: 0o600 });

  const e = env();
  const realm = e.LEASH_REALM_PATH;
  const common = `-gas-fee 1000000ugnot -gas-wanted 20000000 -broadcast -chainid ${e.GNO_CHAIN_ID} -remote ${e.GNO_RPC_URL}`;
  console.log(`Agent "${values.name}" created.
  id:      ${agentId.toHexString()}
  address: ${agentAddress}
  MCP URL: ${e.APP_URL}/api/mcp/a/${agentId.toHexString()}
  Bearer tokens (full and read-only) saved to web/${OUT}.

Next, as the owner (key name for ${owner}):
1. Give the agent GNOT for fees:
   gnokey maketx send -send 3000000ugnot -to ${agentAddress} ${common} <owner-key>
2. Set its allowance (demo: 10 GNOT/day, cap 4, expires in 7 days; recipients comma-separated, "" = any):
   gnokey maketx call -pkgpath ${realm} -func SetAllowance -args ${agentAddress} -args ugnot -args 10000000 -args 86400 -args 4000000 -args ${Math.floor(Date.now() / 1000) + 7 * 86400} -args "<merchant g1...>" ${common} <owner-key>`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
