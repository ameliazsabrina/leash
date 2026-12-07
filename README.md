# Leash

> Working name: `gnoleash`. The hackathon rules disqualify names with a "Gno" prefix, so the submission goes in as **Leash**.

Leash gives an AI agent a Gno.land budget it cannot exceed. The owner's funds sit in a vault realm, each agent gets its own allowance per period, and the realm refuses any spend over it. Agents reach it through a hosted MCP server, so they never hold the owner's keys.

Target: Gnome Tavern hackathon, submissions close **Dec 18, 2026 01:00 UTC**. Network: Onyx testnet (`onyx-1`).

## Repository layout

| Folder | What it holds |
|---|---|
| [`contracts/`](contracts/) | Gno code: the `r/<ns>/leash/v2` vault realm and the `p/<ns>/allowance` pure package |
| [`web/`](web/) | One Next.js app: owner dashboard (frontend) plus API routes and the MCP server (backend) |
| [`docs/`](docs/) | Spec, architecture, build guides, decisions and the build plan. **Start here.** |

## Quickstart (local)

Prerequisites: Go 1.23+, the Gno toolchain (`gno`, `gnodev`, `gnokey`), Node 22, pnpm 10. See [docs/setup.md](docs/setup.md).

```bash
make contracts-test   # gno test on the realm and package
make dev-chain        # gnodev: local chain + gnoweb with our packages loaded
make web-dev          # Next.js dashboard + MCP server on http://localhost:3000
```

## Deployment

Live on the Onyx testnet (`onyx-1`), under the namespace `nym-leash001`, deployed Dec 7 by `g1vndnq4f93xk4mlnsyjjy0ch7mfy3ukdm0gxuf4`.

| Package | Path | Block | Deploy tx |
|---|---|---|---|
| Period math | [`gno.land/p/nym-leash001/allowance`](https://onyx.testnets.gno.land/p/nym-leash001/allowance) | 1687174 | `QFNP8GU3stoJDsbSSE4Wkau6Em0BQqTfvbsZusqS2bg=` |
| Demo token lshUSD | [`gno.land/r/nym-leash001/lshusd`](https://onyx.testnets.gno.land/r/nym-leash001/lshusd) | 1687183 | `Ypk7VzlnZyWFm72I25NP18tPZrwHcSySCwzuuRUEzTs=` |
| Vault realm | [`gno.land/r/nym-leash001/leash/v2`](https://onyx.testnets.gno.land/r/nym-leash001/leash/v2) | 1691087 | `CCx+8O956tD6HlxgMUtq/UYYNIXN8Az7PetdM774KBQ=` |
| Vault realm v1 (superseded: its `SetAllowance` can't be called on Onyx) | [`gno.land/r/nym-leash001/leash/v1`](https://onyx.testnets.gno.land/r/nym-leash001/leash/v1) | 1687191 | `kefVDdbvQ5FywCSfuW6dNnBwcKMNZ3PSO4EHNk52mrQ=` |

lshUSD is listed in `gno.land/r/nt/grc20reg/v0` as `gno.land/r/nym-leash001/lshusd.lshUSD`.

## Docs

- [docs/README.md](docs/README.md): index and reading order
- [docs/spec.md](docs/spec.md): the product and design spec
- [docs/build-plan.md](docs/build-plan.md): milestones up to submission
