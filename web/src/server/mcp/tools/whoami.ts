import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { getGasBalance } from "@/server/chain/client";
import { env } from "@/server/env";
import { LOW_GAS_UGNOT, agentPageUrl, jsonResult, type ToolContext } from "@/server/mcp/context";

export function registerWhoami(server: McpServer, ctx: ToolContext) {
  server.registerTool(
    "whoami",
    {
      title: "Who am I",
      description:
        "Returns this agent's name, on-chain address, status, owner, network and granted scopes. Call it first to learn what you can do.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      const { agent } = ctx;
      const flags: string[] = [];
      const gas = await getGasBalance(agent.agentAddress).catch(() => null);
      if (gas !== null && gas < LOW_GAS_UGNOT) flags.push("low_gas");
      return jsonResult({
        agent: {
          id: agent._id.toHexString(),
          name: agent.name,
          address: agent.agentAddress,
          status: agent.status,
          flags,
        },
        owner: agent.ownerAddress,
        network: { chain_id: env().GNO_CHAIN_ID, realm: env().LEASH_REALM_PATH },
        scopes: ctx.scopes,
        links: { agent_page: agentPageUrl(agent.agentAddress) },
      });
    },
  );
}
