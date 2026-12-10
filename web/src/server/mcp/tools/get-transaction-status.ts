import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { lookupTx } from "@/server/chain/client";
import { collections } from "@/server/db/collections";
import { jsonResult, type ToolContext } from "@/server/mcp/context";
import { refusal } from "@/server/mcp/refusals";

export function registerGetTransactionStatus(server: McpServer, ctx: ToolContext) {
  server.registerTool(
    "get_transaction_status",
    {
      title: "Get transaction status",
      description:
        "Checks whether a payment made it on chain, by tx_hash or by the idempotency_key you used. Use it after a transfer returned \"unknown\"; never resend instead.",
      inputSchema: z.object({
        tx_hash: z.string().regex(/^[0-9A-Fa-f]{64}$/).optional(),
        idempotency_key: z.string().max(64).optional(),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ tx_hash, idempotency_key }) => {
      let hash = tx_hash?.toUpperCase();
      const { activity } = await collections();
      if (!hash && idempotency_key) {
        const row = await activity.findOne({ agentId: ctx.agent._id, idempotencyKey: `k:${idempotency_key}` });
        if (!row) return jsonResult({ status: "not_found" });
        if (row.result === "refused") return jsonResult({ status: "refused", code: row.errorCode });
        hash = row.txHash;
        if (!hash) return jsonResult({ status: row.result === "pending" ? "pending" : "not_found" });
      }
      if (!hash) return jsonResult({ refusal: refusal("INVALID_INPUT", { detail: "Give tx_hash or idempotency_key." }) });

      const r = await lookupTx(hash);
      if (r.status === "not_found") {
        const sent = await activity.findOne({ agentId: ctx.agent._id, txHash: hash });
        return jsonResult({ status: sent ? "pending" : "not_found", tx_hash: hash });
      }
      await activity.updateOne(
        { agentId: ctx.agent._id, txHash: hash, result: { $in: ["pending", "unknown"] } },
        { $set: { result: r.status, height: r.height, updatedAt: new Date(), ...(r.status === "failed" ? { error: r.error } : { gasUsed: r.gasUsed }) } },
      );
      return jsonResult(
        r.status === "confirmed"
          ? { status: "confirmed", tx_hash: hash, height: r.height }
          : { status: "failed", tx_hash: hash, height: r.height, error: r.error },
      );
    },
  );
}
