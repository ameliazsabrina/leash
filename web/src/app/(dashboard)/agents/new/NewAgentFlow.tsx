"use client";

import Link from "next/link";
import { useState } from "react";
import { Window } from "@/app/_landing/Window";
import { AllowanceForm } from "@/components/dashboard/AllowanceForm";
import { GasTopUp } from "@/components/dashboard/GasTopUp";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type Created = { id: string; address: string };

function StepHead({ n, title, done }: { n: number; title: string; done: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className={`inline-flex size-5 items-center justify-center rounded-sm border border-ink text-[0.6875rem] ${done ? "bg-ink text-paper" : ""}`}
      >
        {done ? "✓" : n}
      </span>
      {title}
    </span>
  );
}

export function NewAgentFlow({ owner }: { owner: string }) {
  const [name, setName] = useState("shopper");
  const [created, setCreated] = useState<Created | null>(null);
  const [allowanceSet, setAllowanceSet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const body = await r.json();
    setBusy(false);
    if (!r.ok) return setError(body.error ?? "Couldn't create the agent.");
    setCreated(body as Created);
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <Window title={<StepHead n={1} title="Name it" done={!!created} />}>
        <form onSubmit={create} className="flex flex-col gap-4 p-5">
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="agent-name">Name</FieldLabel>
            <div className="flex gap-3">
              <Input
                id="agent-name"
                value={name}
                maxLength={40}
                disabled={!!created}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!error || undefined}
              />
              {!created && (
                <Button type="submit" disabled={busy || !name.trim()}>
                  {busy ? "Creating…" : "Create"}
                </Button>
              )}
            </div>
            <FieldDescription>
              {created ? (
                <>
                  Address <code className="break-all">{created.address}</code>. Its key was generated on the server and is
                  stored encrypted; you never need it.
                </>
              ) : (
                "Only you see this. The server generates a fresh address for it."
              )}
            </FieldDescription>
            <FieldError>{error}</FieldError>
          </Field>
        </form>
      </Window>

      {created && (
        <Window title={<StepHead n={2} title="Set its allowance" done={allowanceSet} />} aside="signed in Adena">
          <div className="p-5">
            {allowanceSet ? (
              <p className="text-sm">The realm now enforces this allowance. You can change it from the agent page.</p>
            ) : (
              <AllowanceForm
                owner={owner}
                agentId={created.id}
                agentAddress={created.address}
                submitLabel="Set allowance in Adena"
                onDone={() => setAllowanceSet(true)}
              />
            )}
          </div>
        </Window>
      )}

      {created && allowanceSet && (
        <Window title={<StepHead n={3} title="Give it gas" done={false} />} aside="optional">
          <div className="flex flex-col gap-6 p-5">
            <GasTopUp owner={owner} agentAddress={created.address} />
            <Link href={`/agents/${created.id}`} className={buttonVariants({ className: "w-fit" })}>
              Open the agent and connect a client
            </Link>
          </div>
        </Window>
      )}
    </div>
  );
}
