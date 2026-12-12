import "server-only";
import { z } from "zod";
import { ObjectId, type Filter } from "mongodb";
import type { McpServer } from "@modelcontextprotocol/server";
import { collections, type ActivityDoc } from "@/server/db/collections";
import { jsonResult, txUrl, type ToolContext } from "@/server/mcp/context";

export interface ActivityRow {
  at: string;
  tool: string;
  token: string;
  to: string;
  amount: string;
  memo?: string;
  status: string;
  code?: string;
  tx_hash?: string;
  tx_link?: string;
}

export async function activityPage(
  agentId: ObjectId,
  limit: number,
  cursor?: string,
): Promise<{ activity: ActivityRow[]; next_cursor: string | null }> {
  const { activity } = await collections();
  const filter: Filter<ActivityDoc> = { agentId };
  if (cursor && ObjectId.isValid(cursor)) filter._id = { $lt: new ObjectId(cursor) };
  const rows = await activity.find(filter).sort({ _id: -1 }).limit(limit + 1).toArray();
  const page = rows.slice(0, limit);
  return {
    activity: page.map((r) => ({
      at: r.createdAt.toISOString(),
      tool: r.tool,
      token: r.args.token,
      to: r.args.to,
      amount: r.args.amount,
      memo: r.args.memo || undefined,
      status: r.result,
      code: r.errorCode,
      tx_hash: r.txHash,
      tx_link: r.txHash ? txUrl(r.txHash) : undefined,
    })),
    next_cursor: rows.length > limit ? page[page.length - 1]._id.toHexString() : null,
  };
}

export function registerGetActivity(server: McpServer, ctx: ToolContext) {
  server.registerTool(
    "get_activity",
    {
      title: "Get activity",
      description:
        "Lists this agent's recent payments and payment attempts, newest first, with status, refusal code and tx hash. Pass next_cursor back as cursor for older entries.",
      inputSchema: z.object({
        limit: z.number().int().min(1).max(50).default(20),
        cursor: z.string().optional(),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ limit, cursor }) => jsonResult(await activityPage(ctx.agent._id, limit, cursor)),
  );
}
