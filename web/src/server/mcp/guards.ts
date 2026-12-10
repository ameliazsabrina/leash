import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { MongoServerError, ObjectId } from "mongodb";
import { collections } from "@/server/db/collections";

const LOCK_TTL_MS = 60_000;

export async function takeLock(agentId: ObjectId): Promise<(() => Promise<void>) | null> {
  const { agentLocks } = await collections();
  const holder = randomUUID();
  const now = new Date();
  await agentLocks.deleteOne({ agentId, expiresAt: { $lte: now } });
  try {
    await agentLocks.insertOne({
      _id: new ObjectId(),
      agentId,
      holder,
      expiresAt: new Date(now.getTime() + LOCK_TTL_MS),
    });
  } catch (e) {
    if (e instanceof MongoServerError && e.code === 11000) return null;
    throw e;
  }
  return async () => {
    await agentLocks.deleteOne({ agentId, holder });
  };
}

export function idempotencyKey(
  given: string | undefined,
  p: { token: string; to: string; amountBase: bigint; memo: string },
): string {
  if (given) return `k:${given}`;
  const bucket = Math.floor(Date.now() / 60_000);
  const h = createHash("sha256")
    .update([p.token, p.to, p.amountBase.toString(), p.memo, bucket].join("|"))
    .digest("hex")
    .slice(0, 32);
  return `auto:${h}`;
}
