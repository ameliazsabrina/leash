"use client";

import { useState } from "react";
import { Window } from "@/app/_landing/Window";
import { FaucetButton } from "@/components/dashboard/FaucetButton";
import { TxNote } from "@/components/dashboard/TxNote";
import { useTx } from "@/components/dashboard/use-tx";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { deposit, depositToken, withdraw, withdrawToken } from "@/lib/adena";
import { formatAmount, toBase, type TokenBalances } from "@/lib/tokens";

type Mode = "deposit" | "withdraw";

export function VaultToken({ owner, token }: { owner: string; token: TokenBalances }) {
  const [mode, setMode] = useState<Mode>("deposit");
  const [amount, setAmount] = useState("");
  const tx = useTx();
  const base = amount ? toBase(amount, token.decimals) : null;
  const limit = BigInt(mode === "deposit" ? token.wallet : token.vault);
  const invalid = amount !== "" && (base === null || base > limit);
  const id = `amount-${token.symbol}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!base || invalid) return;
    const isGnot = token.key === "ugnot";
    const hash = await tx.run(() =>
      mode === "deposit"
        ? isGnot
          ? deposit(owner, base)
          : depositToken(owner, token.key, base)
        : isGnot
          ? withdraw(owner, base)
          : withdrawToken(owner, token.key, base),
    );
    if (hash) setAmount("");
  }

  return (
    <Window title={token.symbol} aside={token.key === "ugnot" ? "native" : "GRC20"}>
      <div className="flex flex-col gap-6 p-5">
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-xs text-ink/60">In the vault</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums">{formatAmount(token.vault, token.decimals)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink/60">In your wallet</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-ink/70">{formatAmount(token.wallet, token.decimals)}</dd>
          </div>
        </dl>
        {token.faucet && <FaucetButton owner={owner} token={token} />}
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div role="radiogroup" aria-label="Action" className="inline-flex w-fit rounded-md border-[1.5px] border-ink p-0.5">
            {(["deposit", "withdraw"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-9 rounded px-4 text-xs font-semibold capitalize ${mode === m ? "bg-ink text-paper" : ""}`}
              >
                {m}
              </button>
            ))}
          </div>
          <FieldGroup>
            <Field data-invalid={invalid || undefined}>
              <FieldLabel htmlFor={id}>Amount ({token.symbol})</FieldLabel>
              <div className="flex gap-3">
                <Input
                  id={id}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.0"
                  value={amount}
                  aria-invalid={invalid || undefined}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <Button type="submit" disabled={!base || invalid || tx.busy} className="capitalize">
                  {tx.busy ? "Signing…" : mode}
                </Button>
              </div>
              <FieldDescription>
                {invalid
                  ? base === null
                    ? `Enter a positive amount with at most ${token.decimals} decimals.`
                    : `That's more than ${mode === "deposit" ? "your wallet holds" : "the vault holds"}.`
                  : mode === "deposit" && token.key !== "ugnot"
                    ? "Adena asks you to approve the vault for this amount, then deposits it. One signature."
                    : `Max ${formatAmount(limit, token.decimals)} ${token.symbol}.`}
              </FieldDescription>
            </Field>
          </FieldGroup>
          <TxNote state={tx} done={mode === "deposit" ? "Deposited" : "Withdrawn"} />
        </form>
      </div>
    </Window>
  );
}
