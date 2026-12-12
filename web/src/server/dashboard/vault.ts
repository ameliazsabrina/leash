import "server-only";
import { getVaultBalance, getWalletBalance } from "@/server/chain/client";
import { TOKENS } from "@/server/chain/tokens";
import type { TokenBalances } from "@/lib/tokens";


export async function vaultBalances(owner: string): Promise<TokenBalances[]> {
  return Promise.all(
    TOKENS.map(async (t) => {
      const [vault, wallet] = await Promise.all([
        getVaultBalance(owner, t.key),
        getWalletBalance(owner, t.key).catch(() => 0n),
      ]);
      return { symbol: t.symbol, key: t.key, decimals: t.decimals, vault: vault.toString(), wallet: wallet.toString(), faucet: t.faucet };
    }),
  );
}
