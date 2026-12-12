"use client";

import { useState } from "react";
import { TxNote } from "@/components/dashboard/TxNote";
import { useTx } from "@/components/dashboard/use-tx";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { sendGnot } from "@/lib/adena";
import { toBase } from "@/lib/tokens";

export function GasTopUp({ owner, agentAddress, initial = "3" }: { owner: string; agentAddress: string; initial?: string }) {
  const [amount, setAmount] = useState(initial);
  const tx = useTx();
  const base = toBase(amount, 6);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (base) tx.run(() => sendGnot(owner, agentAddress, base));
      }}
      className="flex flex-col gap-3"
    >
      <Field data-invalid={(amount !== "" && !base) || undefined}>
        <FieldLabel htmlFor="gas-amount">Send GNOT for fees</FieldLabel>
        <div className="flex gap-3">
          <Input
            id="gas-amount"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={(amount !== "" && !base) || undefined}
            className="max-w-40"
          />
          <Button type="submit" variant="outline" disabled={!base || tx.busy}>
            {tx.busy ? "Signing…" : "Send"}
          </Button>
        </div>
        <FieldDescription>
          From your wallet to the agent&apos;s address. Each payment costs it about 0.1 GNOT in fees; under 1 GNOT it
          shows a low-gas warning.
        </FieldDescription>
      </Field>
      <TxNote state={tx} done="Sent" />
    </form>
  );
}
