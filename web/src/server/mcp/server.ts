import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { jsonResult, type ToolContext } from "@/server/mcp/context";
import { takeRate } from "@/server/mcp/guards";
import { refusal } from "@/server/mcp/refusals";
import { registerGetActivity } from "@/server/mcp/tools/get-activity";
import { registerGetAllowance } from "@/server/mcp/tools/get-allowance";
import { registerGetBalance } from "@/server/mcp/tools/get-balance";
import { registerGetTransactionStatus } from "@/server/mcp/tools/get-transaction-status";
import { registerListTokens } from "@/server/mcp/tools/list-tokens";
import { registerTransfer } from "@/server/mcp/tools/transfer";
import { registerWhoami } from "@/server/mcp/tools/whoami";

type AnyHandler = (...args: unknown[]) => unknown;

// Every tool registered through this counts against the agent's rate limit before it runs.
function rateLimited(server: McpServer, ctx: ToolContext): McpServer {
  const registerTool = (name: string, config: object, handler: AnyHandler) =>
    (server.registerTool as AnyHandler).call(server, name, config, async (...args: unknown[]) => {
      const retryAfter = await takeRate(ctx.agent._id, name);
      if (retryAfter) return jsonResult({ status: "refused", refusal: refusal("RATE_LIMITED", { retryAfter }) });
      return handler(...args);
    });
  return new Proxy(server, {
    get: (target, prop) => (prop === "registerTool" ? registerTool : Reflect.get(target, prop, target)),
  });
}

export function registerAgentTools(mcp: McpServer, ctx: ToolContext): void {
  const server = rateLimited(mcp, ctx);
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
