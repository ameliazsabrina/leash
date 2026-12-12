import type { NextRequest } from "next/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { verifyAgentToken, type AgentAuth } from "@/server/auth/bearer";
import { origin, resourceMetadataPath } from "@/server/oauth/config";
import { SERVER_INSTRUCTIONS } from "@/server/mcp/instructions";
import { registerAgentTools } from "@/server/mcp/server";

async function handle(req: NextRequest, ctx: RouteContext<"/api/mcp/a/[agentId]">): Promise<Response> {
  const { agentId } = await ctx.params;
  let auth: AgentAuth | null = null;

  const mcp = (r: Request) =>
    createMcpHandler((server) => registerAgentTools(server, auth!), {
      serverInfo: { name: "leash", version: "0.1.0" },
      instructions: SERVER_INSTRUCTIONS,
    })(r);

  return withMcpAuth(
    mcp,
    async (_r, token) => {
      auth = await verifyAgentToken(token, agentId);
      return auth ? { token: token!, clientId: auth.clientId, scopes: auth.scopes, expiresAt: auth.expiresAt } : undefined;
    },
    { required: true, resourceUrl: origin(), resourceMetadataPath: resourceMetadataPath(agentId), requiredScopes: ["leash:read"] },
  )(req);
}

export { handle as GET, handle as POST, handle as DELETE };
