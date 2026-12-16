import "server-only";
import { ObjectId } from "mongodb";
import { ALL_SCOPES, issueBearerToken } from "@/server/auth/bearer";
import { currentOwner } from "@/server/auth/session";
import { sameOrigin } from "@/server/auth/sign-in";
import { getAllowance } from "@/server/chain/client";
import { TOKENS, findToken } from "@/server/chain/tokens";
import { collections, type AgentDoc, type Scope } from "@/server/db/collections";
import { ownedAgent } from "@/server/dashboard/agents";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function ownerFor(req: Request): Promise<string> {
  if (!sameOrigin(req)) throw new HttpError(403, "forbidden");
  const owner = await currentOwner();
  if (!owner) throw new HttpError(401, "Sign in again.");
  return owner;
}

export async function agentFor(req: Request, id: string): Promise<AgentDoc> {
  const owner = await ownerFor(req);
  const agent = await ownedAgent(owner, id);
  if (!agent) throw new HttpError(404, "No such agent.");
  return agent;
}

export function handle(fn: () => Promise<Response>): Promise<Response> {
  return fn().catch((e) => {
    if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Something went wrong on our side." }, { status: 500 });
  });
}

export async function activate(agent: AgentDoc, tokenKey: string): Promise<AgentDoc["status"]> {
  const t = findToken(tokenKey);
  if (!t) throw new HttpError(400, "Unknown token.");
  const onChain = await getAllowance(agent.agentAddress, t.key);
  if (!onChain || onChain.owner !== agent.ownerAddress) {
    throw new HttpError(409, "The chain doesn't show that allowance yet. Wait a few seconds and try again.");
  }
  const { agents } = await collections();
  const status = agent.status === "paused" ? "paused" : "active";
  await agents.updateOne({ _id: agent._id }, { $addToSet: { tokenKeys: t.key }, $set: { status } });
  return status;
}

export async function setPaused(agent: AgentDoc, paused: boolean): Promise<void> {
  if (agent.status === "revoked") throw new HttpError(409, "This agent is revoked.");
  if (agent.status === "created") throw new HttpError(409, "Set an allowance first.");
  const { agents } = await collections();
  await agents.updateOne(
    { _id: agent._id },
    paused ? { $set: { status: "paused", pausedReason: "owner" } } : { $set: { status: "active", resumedAt: new Date() }, $unset: { pausedReason: "" } },
  );
}

export async function markRevoked(agent: AgentDoc): Promise<void> {
  const left = await Promise.all(TOKENS.map((t) => getAllowance(agent.agentAddress, t.key).catch(() => "error" as const)));
  if (left.some((a) => a === "error")) throw new HttpError(502, "Couldn't reach the chain to confirm. Try again.");
  if (left.some((a) => a !== null)) throw new HttpError(409, "The chain still shows an allowance. Wait for the RevokeAll to land, then try again.");
  const { agents, oauthTokens, oauthClients } = await collections();
  const now = new Date();
  await agents.updateOne({ _id: agent._id }, { $set: { status: "revoked" }, $unset: { pausedReason: "" } });
  await oauthTokens.updateMany({ agentId: agent._id, revokedAt: { $exists: false } }, { $set: { revokedAt: now } });
  await oauthClients.updateMany({ agentId: agent._id, revokedAt: { $exists: false } }, { $set: { revokedAt: now } });
}

export async function newBearer(agent: AgentDoc, readOnly: boolean): Promise<string> {
  if (agent.status === "revoked") throw new HttpError(409, "This agent is revoked.");
  const scopes: Scope[] = readOnly ? ["leash:read"] : ALL_SCOPES;
  return issueBearerToken(agent._id, scopes);
}

export async function disconnect(agent: AgentDoc, kind: string, id: string): Promise<void> {
  if (!ObjectId.isValid(id)) throw new HttpError(404, "Not found.");
  const { oauthTokens, oauthClients } = await collections();
  const now = new Date();
  if (kind === "bearer") {
    const r = await oauthTokens.updateOne({ _id: new ObjectId(id), agentId: agent._id, kind: "bearer" }, { $set: { revokedAt: now } });
    if (!r.matchedCount) throw new HttpError(404, "Not found.");
    return;
  }
  const client = await oauthClients.findOneAndUpdate(
    { _id: new ObjectId(id), agentId: agent._id },
    { $set: { revokedAt: now } },
  );
  if (!client) throw new HttpError(404, "Not found.");
  await oauthTokens.updateMany(
    { agentId: agent._id, clientId: client.clientId, revokedAt: { $exists: false } },
    { $set: { revokedAt: now } },
  );
}
