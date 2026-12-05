import { createMcpHandler } from "mcp-handler";

// MCP endpoint for agents. Skeleton: tools are added in src/server/mcp/ and
// registered here. Auth (bearer token -> one agent record) wraps this handler
// with withMcpAuth; see docs/web.md "MCP server" before adding write tools.
const handler = createMcpHandler((server) => {
  server.registerTool(
    "leash_status",
    {
      title: "Leash status",
      description: "Reports which network and vault realm this Leash server uses.",
    },
    async () => ({
      content: [
        {
          type: "text",
          text: `Leash on ${process.env.GNO_CHAIN_ID ?? "unknown chain"}, realm ${process.env.LEASH_REALM_PATH ?? "not set"}. Spending tools are not enabled yet.`,
        },
      ],
    }),
  );
});

export { handler as GET, handler as POST, handler as DELETE };
