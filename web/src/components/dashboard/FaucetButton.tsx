"use client";

import { TxNote } from "@/components/dashboard/TxNote";
import { useTx } from "@/components/dashboard/use-tx";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription } from "@/components/ui/field";
import { claimFaucet } from "@/lib/adena";
import { formatAmount, type TokenBalances } from "@/lib/tokens";

export function FaucetButton({ owner, token }: { owner: string; token: TokenBalances }) {
  const tx = useTx();
  if (!token.faucet) return null;
  const descId = `faucet-desc-${token.symbol}`;
  return (
    <div className="flex flex-col gap-2">
      <Field>
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          aria-describedby={descId}
          disabled={tx.busy}
          onClick={() => tx.run(() => claimFaucet(owner, token.key))}
        >
          {tx.busy ? "Signing…" : `Get ${formatAmount(token.faucet, token.decimals)} ${token.symbol}`}
        </Button>
        <FieldDescription id={descId}>
          Test token, no value. Once a day per wallet, to your wallet; you pay the GNOT fee.
        </FieldDescription>
      </Field>
      <TxNote state={tx} done="Claimed" />
    </div>
  );
}
