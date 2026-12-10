import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { getAllowance, getVaultBalance } from "@/server/chain/client";
import { findToken, fromBase, type TokenInfo } from "@/server/chain/tokens";
import { agentTokens, isoFromUnix, jsonResult, type ToolContext } from "@/server/mcp/context";
import { refusal } from "@/server/mcp/refusals";

export interface AllowanceView {
  token: string;
  per_period: string;
  period_seconds: number;
  spent: string;
  remaining: string;
  window_ends_at?: string;
  per_transfer_cap: string | null;
  expires_at: string | null;
  recipients: string[];
  spendable_now: string;
}

export async function allowanceView(ctx: ToolContext, t: TokenInfo): Promise<AllowanceView | null> {
  const [a, vault] = await Promise.all([
    getAllowance(ctx.agent.agentAddress, t.key),
    getVaultBalance(ctx.agent.ownerAddress, t.key),
  ]);
  if (!a) return null;
  const remaining = BigInt(a.remaining);
  const cap = BigInt(a.perTxCap);
  let spendable = remaining < vault ? remaining : vault;
  if (cap > 0n && cap < spendable) spendable = cap;
  const expired = Number(a.expiresAt) > 0 && Number(a.expiresAt) <= Date.now() / 1000;
  if (expired || spendable < 0n) spendable = 0n;
  return {
    token: t.symbol,
    per_period: fromBase(a.perPeriod, t.decimals),
    period_seconds: Number(a.periodSec),
    spent: fromBase(a.spent, t.decimals),
    remaining: fromBase(a.remaining, t.decimals),
    window_ends_at: isoFromUnix(a.windowEnd),
    per_transfer_cap: cap > 0n ? fromBase(cap, t.decimals) : null,
    expires_at: isoFromUnix(a.expiresAt) ?? null,
    recipients: a.recipients,
    spendable_now: fromBase(spendable, t.decimals),
  };
}

export function registerGetAllowance(server: McpServer, ctx: ToolContext) {
  server.registerTool(
    "get_allowance",
    {
      title: "Get allowance",
      description:
        "Shows this agent's budget per token: limit per period, spent, remaining, window end, per-transfer cap, expiry, allowed recipients, and spendable_now, the most a single transfer can be right now. Check spendable_now before every transfer.",
      inputSchema: z.object({
        token: z.string().optional().describe('Token symbol or key, e.g. "GNOT". Omit for all.'),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ token }) => {
      let tokens = agentTokens(ctx);
      if (token) {
        const t = findToken(token);
        if (!t || !tokens.includes(t)) return jsonResult({ refusal: refusal("INVALID_INPUT", { detail: `Unknown token "${token}".` }) });
        tokens = [t];
      }
      const views = await Promise.all(tokens.map((t) => allowanceView(ctx, t)));
      return jsonResult({ allowances: views.filter((v): v is AllowanceView => v !== null) });
    },
  );
}
