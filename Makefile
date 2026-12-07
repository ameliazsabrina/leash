# Leash: root task runner. Run `make help`.

NAMESPACE   ?= nym-leash001
CHAIN_ID    ?= onyx-1
REMOTE      ?= # Onyx RPC, e.g. https://rpc.<onyx-host>:443 (see docs/setup.md)
KEY         ?= leash-deployer
GAS_WANTED  ?= 150000000
GAS_FEE     ?= 1000000ugnot

PKG_ALLOWANCE = gno.land/p/$(NAMESPACE)/allowance
PKG_LSHUSD    = gno.land/r/$(NAMESPACE)/lshusd
PKG_LEASH     = gno.land/r/$(NAMESPACE)/leash/v2

.PHONY: help contracts-test contracts-lint dev-chain web-install web-dev web-build deploy-allowance deploy-lshusd deploy-leash

help:
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-18s %s\n", $$1, $$2}'

contracts-test: ## Run gno tests and filetests for every contract
	cd contracts && gno test ./...

contracts-lint: ## Lint the Gno code
	cd contracts && gno lint ./...

dev-chain: ## Local chain + gnoweb with our packages loaded (gnodev)
	cd contracts && gnodev ./p/allowance ./r/lshusd ./r/leash/v2

web-install: ## Install web dependencies
	cd web && pnpm install

web-dev: ## Run the dashboard + MCP server locally
	cd web && pnpm dev

web-build: ## Typecheck, lint and build the web app
	cd web && pnpm lint && pnpm build

deploy-allowance: ## Deploy p/allowance to $(CHAIN_ID) (needs registered namespace)
	gnokey maketx addpkg -pkgdir contracts/p/allowance -pkgpath $(PKG_ALLOWANCE) \
		-gas-fee $(GAS_FEE) -gas-wanted $(GAS_WANTED) -broadcast -chainid $(CHAIN_ID) -remote $(REMOTE) $(KEY)

deploy-lshusd: ## Deploy r/lshusd, the demo GRC20, to $(CHAIN_ID)
	gnokey maketx addpkg -pkgdir contracts/r/lshusd -pkgpath $(PKG_LSHUSD) \
		-gas-fee $(GAS_FEE) -gas-wanted $(GAS_WANTED) -broadcast -chainid $(CHAIN_ID) -remote $(REMOTE) $(KEY)

deploy-leash: ## Deploy r/leash/v2 to $(CHAIN_ID) (deploy allowance and lshusd first)
	gnokey maketx addpkg -pkgdir contracts/r/leash/v2 -pkgpath $(PKG_LEASH) \
		-gas-fee $(GAS_FEE) -gas-wanted $(GAS_WANTED) -broadcast -chainid $(CHAIN_ID) -remote $(REMOTE) $(KEY)
