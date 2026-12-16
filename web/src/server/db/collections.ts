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
  pausedReason?: "owner" | "refusal_streak";
  resumedAt?: Date;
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

export interface RateCounterDoc {
  _id: ObjectId;
  agentId: ObjectId;
  bucket: string;
  count: number;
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

export interface OwnerDoc {
  _id: ObjectId;
  address: string;
  createdAt: Date;
  lastSignInAt: Date;
}

export interface AuthNonceDoc {
  _id: ObjectId;
  nonce: string;
  address: string;
  message: string;
  expiresAt: Date;
}

export interface OAuthClientMetadata {
  client_name?: string;
  client_uri?: string;
  logo_uri?: string;
  redirect_uris: string[];
}

export interface OAuthClientDoc {
  _id: ObjectId;
  clientId: string;
  kind: "cimd" | "dcr";
  metadata: OAuthClientMetadata;
  agentId: ObjectId | null;
  ownerAddress?: string;
  scopes: Scope[];
  approvedAt?: Date;
  lastUsedAt?: Date;
  revokedAt?: Date;
  createdAt: Date;
}

export interface OAuthCodeDoc {
  _id: ObjectId;
  codeHash: string;
  clientId: string;
  agentId: ObjectId;
  ownerAddress: string;
  redirectUri: string;
  codeChallenge: string;
  resource: string;
  scopes: Scope[];
  expiresAt: Date;
}

export interface Collections {
  owners: Collection<OwnerDoc>;
  authNonces: Collection<AuthNonceDoc>;
  oauthClients: Collection<OAuthClientDoc>;
  oauthCodes: Collection<OAuthCodeDoc>;
  agents: Collection<AgentDoc>;
  oauthTokens: Collection<OAuthTokenDoc>;
  agentLocks: Collection<AgentLockDoc>;
  activity: Collection<ActivityDoc>;
  rateCounters: Collection<RateCounterDoc>;
}

// Indexes are created once per isolate. Only the outcome is kept across requests,
// never the pending promise: on Workers its I/O belongs to the request that started it.
let indexesReady = false;

export async function collections(): Promise<Collections> {
  const d = await db();
  const c: Collections = {
    owners: d.collection<OwnerDoc>("owners"),
    authNonces: d.collection<AuthNonceDoc>("authNonces"),
    oauthClients: d.collection<OAuthClientDoc>("oauthClients"),
    oauthCodes: d.collection<OAuthCodeDoc>("oauthCodes"),
    agents: d.collection<AgentDoc>("agents"),
    oauthTokens: d.collection<OAuthTokenDoc>("oauthTokens"),
    agentLocks: d.collection<AgentLockDoc>("agentLocks"),
    activity: d.collection<ActivityDoc>("activity"),
    rateCounters: d.collection<RateCounterDoc>("rateCounters"),
  };
  if (indexesReady) return c;
  await Promise.all([
    c.owners.createIndex({ address: 1 }, { unique: true }),
    c.authNonces.createIndex({ nonce: 1 }, { unique: true }),
    c.authNonces.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.oauthClients.createIndex({ clientId: 1, agentId: 1 }, { unique: true }),
    c.oauthClients.createIndex({ agentId: 1 }),
    c.oauthCodes.createIndex({ codeHash: 1 }, { unique: true }),
    c.oauthCodes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.oauthTokens.createIndex({ agentId: 1, clientId: 1 }),
    c.agents.createIndex({ agentAddress: 1 }, { unique: true }),
    c.agents.createIndex({ ownerAddress: 1 }),
    c.oauthTokens.createIndex({ tokenHash: 1 }, { unique: true }),
    c.oauthTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.agentLocks.createIndex({ agentId: 1 }, { unique: true }),
    c.agentLocks.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.activity.createIndex({ agentId: 1, createdAt: -1 }),
    c.activity.createIndex({ agentId: 1, idempotencyKey: 1 }, { unique: true }),
    c.rateCounters.createIndex({ agentId: 1, bucket: 1 }, { unique: true }),
    c.rateCounters.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
  indexesReady = true;
  return c;
}
