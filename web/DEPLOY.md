# Deploying the web app to Cloudflare Workers

The app runs on Cloudflare Workers through the OpenNext adapter (`@opennextjs/cloudflare`).
There are two Workers: `leash-web-staging` and `leash-web` (production), both configured in
[wrangler.jsonc](wrangler.jsonc). CI is [.github/workflows/web.yml](../.github/workflows/web.yml).

| Event | What happens |
|---|---|
| Pull request touching `web/` | lint, typecheck, OpenNext build; uploads a preview version of the staging Worker under the alias `pr-<number>` (no traffic shift) |
| Push to `main` | same checks, deploy staging, smoke test, then production once a reviewer approves the `production` environment |

## Cache Components stays off

`cacheComponents` and `partialPrefetching` are off, and no page exports `instant` (decision D-022).
OpenNext 1.21 doesn't fully support Cache Components: with it on, every page hangs in workerd.
Don't turn it back on until https://github.com/opennextjs/opennextjs-cloudflare/pull/1318 lands and
pages render under `pnpm cf:preview`.

## One-time setup

1. **Cloudflare API token** (My Profile → API Tokens → "Edit Cloudflare Workers" template):
   Workers Scripts Edit, Account Settings Read; add Workers Routes Edit and Zone Read if you use a
   custom domain. Copy the account ID from the dashboard.
2. **GitHub** (Settings → Secrets and variables → Actions): repo secrets `CLOUDFLARE_API_TOKEN` and
   `CLOUDFLARE_ACCOUNT_ID`.
3. **GitHub environments** (Settings → Environments): create `preview`, `staging` and
   `production`. On `production` add required reviewers. On `staging` and `production` add the
   variable `APP_URL` (the deployed URL, used for the smoke test and the environment link).
4. **wrangler.jsonc:** the Workers use the account's workers.dev subdomain `leash-app`:
   staging is `https://leash-web-staging.leash-app.workers.dev`. Production is
   `https://gnoleash.pages.dev`, in front of `https://leash-web.leash-app.workers.dev` (see below). `APP_URL` must be the real public URL, because OAuth
   metadata and redirects are built from it. Changing it (new subdomain or a custom domain via
   `routes`) disconnects every MCP client, so they must reconnect.
   The subdomain must be registered (Workers & Pages → Account details) before the first deploy,
   or Wrangler fails with "register a workers.dev subdomain". Names are global: `leash` was taken.
5. **Worker secrets** (once per environment, from your machine):
   ```bash
   cd web
   npx wrangler secret put MONGODB_URI --env staging
   npx wrangler secret put AGENT_KEY_ENCRYPTION_KEY --env staging
   npx wrangler secret put SESSION_SECRET --env staging
   ```
   Repeat with `--env production`. Generate the two keys with `openssl rand -base64 32`. Use
   different values per environment: agent keys in Mongo are encrypted with
   `AGENT_KEY_ENCRYPTION_KEY`, so staging must never hold the production key. If the Worker does
   not exist yet, `secret put` creates it.
6. **MongoDB Atlas:** a separate database (better, a separate project) per environment, matching
   `MONGODB_DB` in wrangler.jsonc. Workers has no fixed egress IPs, so the Atlas access list must
   allow `0.0.0.0/0`; use a database user scoped to that one database with a long password.

## Production domain

Production is served at `https://gnoleash.pages.dev` by a small Cloudflare Pages project (`gnoleash`).
Its [worker](shortlink/public/_worker.js) passes every request to the `leash-web` Worker through a
service binding. `APP_URL` is the short domain, so sign-in and MCP only work there, not on the
`workers.dev` URL. CI doesn't deploy this project. After changing it, run:

```bash
cd web/shortlink && npx wrangler pages deploy --branch main
```

## How the app differs on Workers

- **Mongo:** Workers can't reuse a socket across requests, so `src/server/db/mongo.ts` opens one
  client per request there (keyed on the request's `ExecutionContext`) and keeps one per process in
  Node. Each request pays a connection handshake; if that becomes too slow, move the client into a
  Durable Object.
- **MCP SDK validator:** `next.config.ts` aliases `@modelcontextprotocol/server/_shims` to the SDK's
  workerd shim. The default Node shim uses Ajv, which compiles schemas with `new Function`, and
  Workers forbids that at load time.
- **Chain RPC:** `next.config.ts` aliases `cross-fetch` to `src/lib/native-fetch.ts`. The gno client
  uses `cross-fetch`, whose Node build (`node-fetch`) crashes on Workers before sending a request.
  `next dev` doesn't show this, so check chain reads with `pnpm cf:preview`.
- **Env files:** OpenNext bundles `.env`, `.env.local` and `.env.production[.local]` into the
  uploaded Worker. `scripts/cf-guard.mjs` makes `cf:deploy:*` and `cf:upload:*` refuse to run while
  any of those exist, so deploy from CI (or move them aside). Server config comes from wrangler
  `vars` and secrets; `NEXT_PUBLIC_*` values are inlined at build time from the workflow's `env`.
- **Node:** Wrangler 4.17x needs Node 22.19 or later (CI uses 24).

## Commands (in `web/`)

| Command | Does |
|---|---|
| `pnpm cf:build -e staging` | OpenNext build only |
| `pnpm cf:preview` | build and run in local workerd (reads `.env.local`; override vars in `.dev.vars.staging`) |
| `pnpm cf:deploy:staging` / `pnpm cf:deploy:production` | build and deploy (CI) |
| `pnpm cf:upload:staging --preview-alias <name>` | upload a version without shifting traffic |
| `npx wrangler rollback --env production` | roll back to the previous version, no rebuild |
| `npx wrangler tail --env production` | live logs (also Workers Logs and Traces in the dashboard) |
