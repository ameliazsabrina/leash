import "server-only";
import { encodeSecp256k1Pubkey, pubkeyToAddress, serializeSignDoc, type StdSignDoc } from "@cosmjs/amino";
import { Secp256k1, Secp256k1Signature, sha256 } from "@cosmjs/crypto";
import { fromBase64, toBase64, toUtf8 } from "@cosmjs/encoding";

const MSG_TYPE = "sign/MsgSignData";
const PUBKEY_TYPE = "/tm.PubKeySecp256k1";
const HALF_ORDER = BigInt("0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0");

export interface ArbitraryProof {
  signed: unknown;
  signature: { pubKey: { typeUrl: string; value: string }; signature: string };
}

export function arbitrarySignDoc(chainId: string, signer: string, data: string): StdSignDoc {
  return {
    chain_id: chainId,
    account_number: "0",
    sequence: "0",
    fee: { amount: [], gas: "0" },
    msgs: [{ type: MSG_TYPE, value: { signer, data: toBase64(toUtf8(data)) } }],
    memo: "",
  };
}

function isLowS(sig: Uint8Array): boolean {
  return BigInt("0x" + Buffer.from(sig.slice(32)).toString("hex")) <= HALF_ORDER;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

export async function verifyArbitrary(
  proof: ArbitraryProof,
  expected: { signer: string; chainId: string; data: string },
): Promise<boolean> {
  try {
    const { pubKey, signature } = proof.signature;
    if (pubKey.typeUrl !== PUBKEY_TYPE) return false;
    const publicKey = Secp256k1.compressPubkey(fromBase64(pubKey.value));
    if (pubkeyToAddress(encodeSecp256k1Pubkey(publicKey), "g") !== expected.signer) return false;
    const sig = fromBase64(signature);
    if (sig.length !== 64 || !isLowS(sig)) return false;
    const bytes = serializeSignDoc(arbitrarySignDoc(expected.chainId, expected.signer, expected.data));
    if (!sameBytes(serializeSignDoc(proof.signed as StdSignDoc), bytes)) return false;
    return await Secp256k1.verifySignature(Secp256k1Signature.fromFixedLength(sig), sha256(bytes), publicKey);
  } catch {
    return false;
  }
}
