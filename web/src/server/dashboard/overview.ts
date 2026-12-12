import "server-only";
import { io } from "next/cache";
import { ObjectId } from "mongodb";
import { collections } from "@/server/db/collections";
import { listAgents, type AgentSummary } from "@/server/dashboard/agents";
import { vaultBalances } from "@/server/dashboard/vault";
import { findToken, toBase } from "@/server/chain/tokens";
import type { TokenBalances } from "@/lib/tokens";

export interface FeedRow {
  id: string;
  at: string;
  agentId: string;
  agentName: string;
  token: string;
  to: string;
  amount: string;
  memo?: string;
  status: string;
  code?: string;
  txHash?: string;
}

export interface TokenOverview extends TokenBalances {
  spentThisWindow: string;
}

export interface Overview {
  tokens: TokenOverview[];
  agents: AgentSummary[];
  feed: FeedRow[];
  clients: number;
}

export async function overview(owner: string): Promise<Overview> {
  await io();
  const [balances, agents] = await Promise.all([vaultBalances(owner), listAgents(owner)]);
  const { activity } = await collections();
  const byId = new Map(agents.map((a) => [a.id, a.name]));
  const docs = await activity
    .find({ agentId: { $in: agents.map((a) => new ObjectId(a.id)) } })
    .sort({ _id: -1 })
    .limit(10)
    .toArray();

  const tokens = balances.map((b) => {
    let spent = 0n;
    for (const a of agents) {
      if (a.status !== "active") continue;
      for (const al of a.allowances) {
        if (findToken(al.token)?.key !== b.key) continue;
        spent += al.spent === "0" ? 0n : (toBase(al.spent, b.decimals) ?? 0n);
      }
    }
    return { ...b, spentThisWindow: spent.toString() };
  });

  return {
    tokens,
    agents,
    clients: agents.reduce((n, a) => n + a.clients, 0),
    feed: docs.map((d) => ({
      id: d._id.toHexString(),
      at: d.createdAt.toISOString(),
      agentId: d.agentId.toHexString(),
      agentName: byId.get(d.agentId.toHexString()) ?? "agent",
      token: d.args.token,
      to: d.args.to,
      amount: d.args.amount,
      memo: d.args.memo || undefined,
      status: d.result,
      code: d.errorCode,
      txHash: d.txHash,
    })),
  };
}
