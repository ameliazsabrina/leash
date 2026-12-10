import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import type { ToolContext } from "@/server/mcp/context";
import { registerGetActivity } from "@/server/mcp/tools/get-activity";
import { registerGetAllowance } from "@/server/mcp/tools/get-allowance";
import { registerGetBalance } from "@/server/mcp/tools/get-balance";
import { registerGetTransactionStatus } from "@/server/mcp/tools/get-transaction-status";
import { registerListTokens } from "@/server/mcp/tools/list-tokens";
import { registerTransfer } from "@/server/mcp/tools/transfer";
import { registerWhoami } from "@/server/mcp/tools/whoami";

export function registerAgentTools(server: McpServer, ctx: ToolContext): void {
  registerWhoami(server, ctx);
  if (ctx.scopes.includes("leash:read")) {
    registerListTokens(server, ctx);
    registerGetBalance(server, ctx);
    registerGetAllowance(server, ctx);
    registerGetActivity(server, ctx);
    registerGetTransactionStatus(server, ctx);
  }
  if (ctx.scopes.includes("leash:transfer")) registerTransfer(server, ctx);
}
