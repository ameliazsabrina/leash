import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { getGasBalance, getVaultBalance } from "@/server/chain/client";
import { findToken, fromBase } from "@/server/chain/tokens";
import { LOW_GAS_UGNOT, agentTokens, jsonResult, type ToolContext } from "@/server/mcp/context";
import { refusal } from "@/server/mcp/refusals";

export function registerGetBalance(server: McpServer, ctx: ToolContext) {
  server.registerTool(
    "get_balance",
    {
      title: "Get balance",
      description:
        "Shows what the owner's vault holds for each token this agent may spend, and the agent's own GNOT for network fees.",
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
      const [vault, gas] = await Promise.all([
        Promise.all(
          tokens.map(async (t) => {
            const base = await getVaultBalance(ctx.agent.ownerAddress, t.key);
            return { token: t.symbol, amount: fromBase(base, t.decimals), amount_base: base.toString() };
          }),
        ),
        getGasBalance(ctx.agent.agentAddress),
      ]);
      return jsonResult({
        vault,
        gas: { token: "GNOT", amount: fromBase(gas, 6), low: gas < LOW_GAS_UGNOT },
      });
    },
  );
}
