import "server-only";
import { ObjectId } from "mongodb";
import { GnoWallet } from "@gnolang/gno-js-client";
import { encryptKey } from "@/server/crypto/keys";
import { collections } from "@/server/db/collections";

export async function createAgent(owner: string, name: string, tokenKeys: string[]): Promise<{ agentId: ObjectId; agentAddress: string }> {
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
    name,
    agentAddress,
    key,
    tokenKeys,
    status: "created",
    createdAt: new Date(),
  });
  return { agentId, agentAddress };
}
