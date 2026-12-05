# Leash

> Working name: `gnoleash`. The hackathon rules disqualify names with a "Gno" prefix, so the submission goes in as **Leash**.

Leash gives an AI agent a Gno.land budget it cannot exceed. The owner's funds sit in a vault realm, each agent gets its own allowance per period, and the realm refuses any spend over it. Agents reach it through a hosted MCP server, so they never hold the owner's keys.

Target: Gnome Tavern hackathon, submissions close **Dec 18, 2026 01:00 UTC**. Network: Onyx testnet (`onyx-1`).

## Repository layout

| Folder | What it holds |
|---|---|
| [`contracts/`](contracts/) | Gno code: the `r/<ns>/leash/v1` vault realm and the `p/<ns>/allowance` pure package |
| [`web/`](web/) | One Next.js app: owner dashboard (frontend) plus API routes and the MCP server (backend) |
| [`docs/`](docs/) | Spec, architecture, build guides, decisions and the build plan. **Start here.** |

## Quickstart (local)

Prerequisites: Go 1.23+, the Gno toolchain (`gno`, `gnodev`, `gnokey`), Node 22, pnpm 10. See [docs/setup.md](docs/setup.md).

```bash
make contracts-test   # gno test on the realm and package
make dev-chain        # gnodev: local chain + gnoweb with our packages loaded
make web-dev          # Next.js dashboard + MCP server on http://localhost:3000
```

## Docs

- [docs/README.md](docs/README.md): index and reading order
- [docs/spec.md](docs/spec.md): the product and design spec
- [docs/build-plan.md](docs/build-plan.md): milestones up to submission
