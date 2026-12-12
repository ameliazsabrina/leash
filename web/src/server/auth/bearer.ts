import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { collections, type AgentDoc, type Scope } from "@/server/db/collections";

export const ALL_SCOPES: Scope[] = ["leash:read", "leash:transfer", "leash:approval"];

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueBearerToken(agentId: ObjectId, scopes: Scope[] = ALL_SCOPES): Promise<string> {
  const token = `lsh_${randomBytes(32).toString("base64url")}`;
  const { oauthTokens } = await collections();
  await oauthTokens.insertOne({
    _id: new ObjectId(),
    tokenHash: hashToken(token),
    kind: "bearer",
    agentId,
    clientId: "bearer",
    scopes,
    createdAt: new Date(),
  });
  return token;
}

export interface AgentAuth {
  agent: AgentDoc;
  scopes: Scope[];
  clientId: string;
  expiresAt?: number;
}

const LAST_USED_EVERY_MS = 60_000;

export async function verifyAgentToken(token: string | undefined, pathAgentId: string): Promise<AgentAuth | null> {
  if (!token || !ObjectId.isValid(pathAgentId)) return null;
  const { oauthTokens, agents, oauthClients } = await collections();
  const doc = await oauthTokens.findOne({ tokenHash: hashToken(token) });
  if (!doc || doc.revokedAt || doc.kind === "refresh") return null;
  if (doc.expiresAt && doc.expiresAt.getTime() <= Date.now()) return null;
  if (!doc.agentId.equals(new ObjectId(pathAgentId))) return null;
  const agent = await agents.findOne({ _id: doc.agentId });
  if (!agent || agent.status === "revoked") return null;
  if (doc.kind === "access") {
    const grant = await oauthClients.findOne({ clientId: doc.clientId, agentId: doc.agentId });
    if (!grant || grant.revokedAt || grant.ownerAddress !== agent.ownerAddress) return null;
    if (!grant.lastUsedAt || Date.now() - grant.lastUsedAt.getTime() > LAST_USED_EVERY_MS) {
      await oauthClients.updateOne({ _id: grant._id }, { $set: { lastUsedAt: new Date() } });
    }
  }
  return {
    agent,
    scopes: doc.scopes,
    clientId: doc.clientId,
    expiresAt: doc.expiresAt ? Math.floor(doc.expiresAt.getTime() / 1000) : undefined,
  };
}
