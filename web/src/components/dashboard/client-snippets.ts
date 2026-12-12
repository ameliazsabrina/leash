export interface ClientSetup {
  id: string;
  client: string;
  surfaces: string;
  code: string;
  note?: string;
}

export function clientSetups(url: string): ClientSetup[] {
  return [
    { id: "claude-code", client: "Claude Code", surfaces: "cli", code: `claude mcp add --transport http leash ${url}` },
    {
      id: "claude-app",
      client: "Claude app",
      surfaces: "desktop · web",
      code: url,
      note: "Settings → Connectors → Add custom connector, then paste the URL.",
    },
    { id: "cursor", client: "Cursor", surfaces: "desktop", code: JSON.stringify({ mcpServers: { leash: { url } } }, null, 2), note: "~/.cursor/mcp.json" },
    { id: "codex", client: "Codex", surfaces: "cli", code: `[mcp_servers.leash]\nurl = "${url}"`, note: "~/.codex/config.toml" },
    { id: "stdio", client: "Other MCP clients", surfaces: "stdio bridge", code: `npx mcp-remote ${url}` },
  ];
}
