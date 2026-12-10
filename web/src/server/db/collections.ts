import "server-only";
import type { Collection, ObjectId } from "mongodb";
import type { EncryptedKey } from "@/server/crypto/keys";
import { db } from "@/server/db/mongo";

export type AgentStatus = "created" | "active" | "paused" | "revoked";

export interface AgentDoc {
  _id: ObjectId;
  ownerAddress: string;
  name: string;
  agentAddress: string;
  key: EncryptedKey;
  tokenKeys: string[];
  status: AgentStatus;
  pausedReason?: string;
  createdAt: Date;
}

export type Scope = "leash:read" | "leash:transfer" | "leash:approval";

export interface OAuthTokenDoc {
  _id: ObjectId;
  tokenHash: string;
  kind: "access" | "refresh" | "bearer";
  agentId: ObjectId;
  clientId: string;
  scopes: Scope[];
  expiresAt?: Date;
  revokedAt?: Date;
  createdAt: Date;
}

export interface AgentLockDoc {
  _id: ObjectId;
  agentId: ObjectId;
  holder: string;
  expiresAt: Date;
}

export type ActivityResult = "pending" | "confirmed" | "refused" | "failed" | "unknown";

export interface ActivityDoc {
  _id: ObjectId;
  agentId: ObjectId;
  tool: "transfer";
  idempotencyKey: string;
  args: { token: string; to: string; amount: string; amountBase: string; memo: string };
  result: ActivityResult;
  errorCode?: string;
  error?: string;
  txHash?: string;
  height?: number;
  gasUsed?: number;
  response?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Collections {
  agents: Collection<AgentDoc>;
  oauthTokens: Collection<OAuthTokenDoc>;
  agentLocks: Collection<AgentLockDoc>;
  activity: Collection<ActivityDoc>;
}

const globalForIdx = globalThis as unknown as { leashIndexes?: Promise<void> };

export async function collections(): Promise<Collections> {
  const d = await db();
  const c: Collections = {
    agents: d.collection<AgentDoc>("agents"),
    oauthTokens: d.collection<OAuthTokenDoc>("oauthTokens"),
    agentLocks: d.collection<AgentLockDoc>("agentLocks"),
    activity: d.collection<ActivityDoc>("activity"),
  };
  globalForIdx.leashIndexes ??= (async () => {
    await Promise.all([
      c.agents.createIndex({ agentAddress: 1 }, { unique: true }),
      c.agents.createIndex({ ownerAddress: 1 }),
      c.oauthTokens.createIndex({ tokenHash: 1 }, { unique: true }),
      c.oauthTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      c.agentLocks.createIndex({ agentId: 1 }, { unique: true }),
      c.agentLocks.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      c.activity.createIndex({ agentId: 1, createdAt: -1 }),
      c.activity.createIndex({ agentId: 1, idempotencyKey: 1 }, { unique: true }),
    ]);
  })();
  await globalForIdx.leashIndexes;
  return c;
}
