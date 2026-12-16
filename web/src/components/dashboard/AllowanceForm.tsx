"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Choice } from "@/components/dashboard/Choice";
import { TxNote } from "@/components/dashboard/TxNote";
import {
  DEFAULT_DRAFT,
  EXPIRIES,
  PERIODS,
  parseDraft,
  type AllowanceDraft,
} from "@/components/dashboard/allowance-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AdenaError, setAllowance } from "@/lib/adena";
import { TOKENS } from "@/lib/tokens";

const TOKEN_OPTIONS = TOKENS.map((t) => ({ value: t.key, label: t.symbol }));

export function AllowanceForm({
  owner,
  agentId,
  agentAddress,
  initial,
  submitLabel = "Sign in Adena",
  lockToken = false,
  onDone,
}: {
  lockToken?: boolean;
  owner: string;
  agentId: string;
  agentAddress: string;
  initial?: Partial<AllowanceDraft>;
  submitLabel?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<AllowanceDraft>({ ...DEFAULT_DRAFT, ...initial });
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<{ busy: boolean; error: string | null; hash: string | null }>({
    busy: false,
    error: null,
    hash: null,
  });
  const { value, errors } = parseDraft(draft);
  const periods = PERIODS.some((p) => p.value === draft.periodSec)
    ? PERIODS
    : [...PERIODS, { value: draft.periodSec, label: `per ${draft.periodSec} s` }];
  const symbol = TOKENS.find((t) => t.key === draft.tokenKey)?.symbol ?? "";
  const show = (k: keyof AllowanceDraft) => (touched ? errors[k] : undefined);
  const set = (k: keyof AllowanceDraft) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!value) return;
    setState({ busy: true, error: null, hash: null });
    try {
      const hash = await setAllowance(owner, {
        agent: agentAddress,
        tokenKey: value.token.key,
        perPeriod: value.perPeriod,
        periodSec: value.periodSec,
        perTxCap: value.perTxCap,
        expiresAt: value.expiryDays > 0 ? Math.floor(Date.now() / 1000) + value.expiryDays * 86400 : 0,
        recipients: value.recipients,
      });
      setState({ busy: true, error: null, hash });
      const r = await fetch(`/api/agents/${agentId}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenKey: value.token.key }),
      });
      if (!r.ok) throw new AdenaError((await r.json()).error ?? "The server couldn't confirm the allowance.");
      setState({ busy: false, error: null, hash });
      router.refresh();
      onDone?.();
    } catch (err) {
      setState((s) => ({ busy: false, hash: s.hash, error: err instanceof AdenaError ? err.message : "Something went wrong." }));
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        <div className="grid gap-5 @xl/field-group:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="al-token">Token</FieldLabel>
            <Choice id="al-token" options={TOKEN_OPTIONS} value={draft.tokenKey} onChange={set("tokenKey")} disabled={lockToken} />
          </Field>
          <Field data-invalid={!!show("perPeriod") || undefined}>
            <FieldLabel htmlFor="al-amount">Limit ({symbol})</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="al-amount"
                inputMode="decimal"
                autoComplete="off"
                value={draft.perPeriod}
                onChange={(e) => set("perPeriod")(e.target.value)}
                aria-invalid={!!show("perPeriod") || undefined}
              />
              <div className="w-32 shrink-0">
                <Choice id="al-period" options={periods} value={draft.periodSec} onChange={set("periodSec")} />
              </div>
            </div>
            <FieldError>{show("perPeriod")}</FieldError>
          </Field>
        </div>
        <FieldDescription className="max-w-prose">
          The period is a fixed window that starts when you first set the allowance, not a rolling one. An agent that spends
          the full limit just before a window ends can spend it again just after, so up to 2× the limit across one boundary.
        </FieldDescription>
        <div className="grid gap-5 @xl/field-group:grid-cols-2">
          <Field data-invalid={!!show("perTxCap") || undefined}>
            <FieldLabel htmlFor="al-cap">Most per payment ({symbol})</FieldLabel>
            <Input
              id="al-cap"
              inputMode="decimal"
              autoComplete="off"
              placeholder="no cap"
              value={draft.perTxCap}
              onChange={(e) => set("perTxCap")(e.target.value)}
              aria-invalid={!!show("perTxCap") || undefined}
            />
            <FieldError>{show("perTxCap")}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor="al-expiry">Expires</FieldLabel>
            <Choice id="al-expiry" options={EXPIRIES} value={draft.expiryDays} onChange={set("expiryDays")} />
          </Field>
        </div>
        <Field data-invalid={!!show("recipients") || undefined}>
          <FieldLabel htmlFor="al-recipients">Allowed recipients</FieldLabel>
          <Textarea
            id="al-recipients"
            rows={3}
            spellCheck={false}
            placeholder="g1… one per line. Leave empty to allow any address."
            value={draft.recipients}
            onChange={(e) => set("recipients")(e.target.value)}
            aria-invalid={!!show("recipients") || undefined}
            className="font-mono text-xs"
          />
          <FieldDescription>Up to 10. The realm refuses payments to anyone else.</FieldDescription>
          <FieldError>{show("recipients")}</FieldError>
        </Field>
      </FieldGroup>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={state.busy}>
          {state.busy ? (state.hash ? "Confirming on chain…" : "Waiting for Adena…") : submitLabel}
        </Button>
        <TxNote state={state} done="Allowance set" />
      </div>
    </form>
  );
}
