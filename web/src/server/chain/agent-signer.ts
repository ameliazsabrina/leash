import "server-only";
import { GnoWallet, MsgCall, decodeTxMessages } from "@gnolang/gno-js-client";
import type { Tx } from "@gnolang/tm2-js-client";
import { provider } from "@/server/chain/client";
import { decryptKey, type EncryptedKey } from "@/server/crypto/keys";
import { env } from "@/server/env";

const MSG_CALL_TYPE = "/vm.m_call";

export interface SpendArgs {
  tokenKey: string;
  to: string;
  amount: bigint;
  memo: string;
  deadline: number;
}

export interface Fee {
  gasWanted: bigint;
  gasFee: string;
}

export function buildSpendTx(caller: string, args: SpendArgs, fee: Fee): Tx {
  const msg: MsgCall = {
    caller,
    send: "",
    max_deposit: "",
    pkg_path: env().LEASH_REALM_PATH,
    func: "Spend",
    args: [args.tokenKey, args.to, args.amount.toString(), args.memo, String(args.deadline)],
  };
  return {
    messages: [{ type_url: MSG_CALL_TYPE, value: MsgCall.encode(msg).finish() }],
    fee: { gas_wanted: fee.gasWanted, gas_fee: fee.gasFee },
    memo: "",
    signatures: [],
  };
}

export function assertSpendOnly(tx: Tx, agentAddress: string): void {
  if (tx.messages.length !== 1) throw new Error("signing guard: exactly one message allowed");
  const [m] = tx.messages;
  if (m.type_url !== MSG_CALL_TYPE) throw new Error("signing guard: only MsgCall allowed");
  const call = MsgCall.decode(m.value);
  if (call.pkg_path !== env().LEASH_REALM_PATH) throw new Error("signing guard: wrong realm");
  if (call.func !== "Spend") throw new Error("signing guard: only Spend allowed");
  if (call.send !== "" || call.max_deposit !== "") throw new Error("signing guard: no coins allowed");
  if (call.caller !== agentAddress) throw new Error("signing guard: caller is not the agent");
}

export async function signSpend(tx: Tx, agentAddress: string, key: EncryptedKey, aad: string): Promise<Tx> {
  assertSpendOnly(tx, agentAddress);
  const privateKey = decryptKey(key, aad);
  try {
    const wallet = await GnoWallet.fromPrivateKey(privateKey, { addressPrefix: "g" });
    if ((await wallet.getAddress()) !== agentAddress) throw new Error("signing guard: key does not match agent");
    wallet.connect(await provider());
    return await wallet.signTransaction(tx, decodeTxMessages);
  } finally {
    privateKey.fill(0);
  }
}
