import "server-only";
import { io } from "next/cache";
import { ObjectId } from "mongodb";
import { getGasBalance } from "@/server/chain/client";
import { TOKENS, fromBase } from "@/server/chain/tokens";
import { collections, type AgentDoc, type AgentStatus, type Scope } from "@/server/db/collections";
import { LOW_GAS_UGNOT } from "@/server/mcp/context";
import { activityPage, type ActivityRow } from "@/server/mcp/tools/get-activity";
import { allowanceView, type AllowanceView } from "@/server/mcp/tools/get-allowance";

export async function ownedAgent(owner: string, id: string): Promise<AgentDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  const { agents } = await collections();
  return agents.findOne({ _id: new ObjectId(id), ownerAddress: owner });
}

export async function allowancesOf(agent: AgentDoc): Promise<AllowanceView[]> {
  const ctx = { agent, scopes: [] as Scope[], clientId: "dashboard" };
  const views = await Promise.all(
    TOKENS.filter((t) => agent.tokenKeys.includes(t.key)).map((t) => allowanceView(ctx, t).catch(() => null)),
  );
  return views.filter((v): v is AllowanceView => v !== null);
}

export interface AgentSummary {
  id: string;
  name: string;
  address: string;
  status: AgentStatus;
  flags: string[];
  gas: string;
  clients: number;
  allowances: AllowanceView[];
}

async function connectedCount(agentId: ObjectId): Promise<number> {
  const { oauthClients, oauthTokens } = await collections();
  const [clients, bearers] = await Promise.all([
    oauthClients.countDocuments({ agentId, revokedAt: { $exists: false }, approvedAt: { $exists: true } }),
    oauthTokens.countDocuments({ agentId, kind: "bearer", revokedAt: { $exists: false } }),
  ]);
  return clients + bearers;
}

async function summarize(agent: AgentDoc): Promise<AgentSummary> {
  const [gas, clients, allowances] = await Promise.all([
    getGasBalance(agent.agentAddress).catch(() => null),
    connectedCount(agent._id),
    agent.status === "revoked" ? Promise.resolve([]) : allowancesOf(agent),
  ]);
  const flags: string[] = [];
  if (gas !== null && gas < LOW_GAS_UGNOT && agent.status !== "revoked") flags.push("low_gas");
  if (clients === 0 && agent.status !== "revoked") flags.push("no_clients");
  return {
    id: agent._id.toHexString(),
    name: agent.name,
    address: agent.agentAddress,
    status: agent.status,
    flags,
    gas: gas === null ? "?" : fromBase(gas, 6),
    clients,
    allowances,
  };
}

export async function listAgents(owner: string): Promise<AgentSummary[]> {
  await io();
  const { agents } = await collections();
  const docs = await agents.find({ ownerAddress: owner }).sort({ createdAt: -1 }).toArray();
  return Promise.all(docs.map(summarize));
}

export interface ConnectedClient {
  id: string;
  kind: "oauth" | "bearer";
  name: string;
  detail: string;
  scopes: Scope[];
  since: string;
  lastUsedAt?: string;
}

export interface AgentDetail extends AgentSummary {
  pausedReason?: string;
  tokenKeys: string[];
  activity: ActivityRow[];
  connected: ConnectedClient[];
}

export async function agentDetail(owner: string, id: string): Promise<AgentDetail | null> {
  await io();
  const agent = await ownedAgent(owner, id);
  if (!agent) return null;
  const { oauthClients, oauthTokens } = await collections();
  const [summary, activity, clients, bearers] = await Promise.all([
    summarize(agent),
    activityPage(agent._id, 20),
    oauthClients.find({ agentId: agent._id, approvedAt: { $exists: true }, revokedAt: { $exists: false } }).toArray(),
    oauthTokens.find({ agentId: agent._id, kind: "bearer", revokedAt: { $exists: false } }).sort({ createdAt: -1 }).toArray(),
  ]);
  return {
    ...summary,
    pausedReason: agent.pausedReason,
    tokenKeys: agent.tokenKeys,
    activity: activity.activity,
    connected: [
      ...clients.map((c) => ({
        id: c._id.toHexString(),
        kind: "oauth" as const,
        name: c.metadata.client_name || new URL(c.metadata.redirect_uris[0] ?? c.clientId).host || c.clientId,
        detail: c.metadata.redirect_uris[0] ? new URL(c.metadata.redirect_uris[0]).host : c.clientId,
        scopes: c.scopes,
        since: (c.approvedAt ?? c.createdAt).toISOString(),
        lastUsedAt: c.lastUsedAt?.toISOString(),
      })),
      ...bearers.map((b) => ({
        id: b._id.toHexString(),
        kind: "bearer" as const,
        name: "Bearer token",
        detail: "Authorization: Bearer header",
        scopes: b.scopes,
        since: b.createdAt.toISOString(),
      })),
    ],
  };
}
