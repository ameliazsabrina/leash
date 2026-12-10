import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { agentTokens, jsonResult, type ToolContext } from "@/server/mcp/context";

export function registerListTokens(server: McpServer, ctx: ToolContext) {
  server.registerTool(
    "list_tokens",
    {
      title: "List tokens",
      description: "Lists the tokens this agent may pay with: symbol, realm key, decimals and name.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () =>
      jsonResult({
        tokens: agentTokens(ctx).map(({ symbol, key, decimals, name }) => ({ symbol, key, decimals, name })),
      }),
  );
}
