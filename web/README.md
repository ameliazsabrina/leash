# web

One Next.js 16 app holding both halves of Leash's off-chain side. Full guide: [../docs/web.md](../docs/web.md). Deploying to Cloudflare: [DEPLOY.md](DEPLOY.md).

- **Frontend:** the owner dashboard (Adena wallet: deposit, create agent, set limit, revoke, activity) in `src/app`.
- **Backend:** route handlers in `src/app/api/*` and server-only code in `src/server/*`: the MCP server, OAuth, agent key custody, chain client, MongoDB.

```
src/
  app/                  pages (dashboard) and route handlers
    api/mcp/route.ts    MCP endpoint for agents (Streamable HTTP)
  components/           client UI
  lib/                  code safe for the browser (formatting, shared types)
  server/               server-only: never import from a client component
    env.ts              validated environment
    chain/              gno-js-client wrapper, simulate/sign/broadcast, error mapping
    db/                 MongoDB client and collections
    crypto/             agent key encryption
    mcp/                MCP tool definitions
    auth/               owner sign-in, OAuth for MCP clients
```

```bash
cp .env.example .env.local   # then fill it in
pnpm install
pnpm dev                     # http://localhost:3000, MCP at /api/mcp
pnpm lint && pnpm build
```
