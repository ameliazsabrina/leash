import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { MongoServerError, ObjectId } from "mongodb";
import { collections, type AgentDoc } from "@/server/db/collections";

const LOCK_TTL_MS = 60_000;

const MINUTE_MS = 60_000;
const CALLS_PER_MINUTE = 30;
const TRANSFERS_PER_MINUTE = 6;

export const STREAK_REFUSALS = 5;
export const STREAK_MINUTES = 10;

async function countCall(agentId: ObjectId, bucket: string, expiresAt: Date): Promise<number> {
  const { rateCounters } = await collections();
  const bump = () =>
    rateCounters.findOneAndUpdate(
      { agentId, bucket },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after" },
    );
  // Two first calls in the same minute can both try to insert; the loser counts on retry.
  const row = await bump().catch((e) => {
    if (e instanceof MongoServerError && e.code === 11000) return bump();
    throw e;
  });
  return row!.count;
}

/** Counts one tool call. Returns when to retry if the agent is over a limit, else null. */
export async function takeRate(agentId: ObjectId, tool: string): Promise<Date | null> {
  const minute = Math.floor(Date.now() / MINUTE_MS);
  const resetsAt = new Date((minute + 1) * MINUTE_MS);
  const expiresAt = new Date(resetsAt.getTime() + MINUTE_MS);
  if ((await countCall(agentId, `calls:${minute}`, expiresAt)) > CALLS_PER_MINUTE) return resetsAt;
  if (tool === "transfer" && (await countCall(agentId, `transfer:${minute}`, expiresAt)) > TRANSFERS_PER_MINUTE) return resetsAt;
  return null;
}

/** Pauses an active agent after too many refused payments. Refusals before the last resume don't count. */
export async function pauseOnRefusalStreak(agent: AgentDoc): Promise<void> {
  const { activity, agents } = await collections();
  const since = new Date(Math.max(Date.now() - STREAK_MINUTES * MINUTE_MS, agent.resumedAt?.getTime() ?? 0));
  const refusals = await activity.countDocuments(
    { agentId: agent._id, result: "refused", createdAt: { $gte: since } },
    { limit: STREAK_REFUSALS },
  );
  if (refusals < STREAK_REFUSALS) return;
  await agents.updateOne({ _id: agent._id, status: "active" }, { $set: { status: "paused", pausedReason: "refusal_streak" } });
}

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
