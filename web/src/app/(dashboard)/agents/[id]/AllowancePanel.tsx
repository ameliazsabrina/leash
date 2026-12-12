"use client";

import { useState } from "react";
import { Window } from "@/app/_landing/Window";
import { AllowanceForm } from "@/components/dashboard/AllowanceForm";
import { SpendBar } from "@/components/dashboard/SpendBar";
import { Button } from "@/components/ui/button";
import { findToken } from "@/lib/tokens";
import type { AllowanceView } from "@/server/mcp/tools/get-allowance";

function when(iso: string | null | undefined): string {
  if (!iso) return "never";
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function AllowancePanel({
  owner,
  agentId,
  agentAddress,
  allowance: a,
}: {
  owner: string;
  agentId: string;
  agentAddress: string;
  allowance: AllowanceView;
}) {
  const [editing, setEditing] = useState(false);
  const key = findToken(a.token)?.key ?? "ugnot";
  return (
    <Window
      title={`${a.token} allowance`}
      aside={
        <Button variant="link" size="xs" onClick={() => setEditing((v) => !v)}>
          {editing ? "Cancel" : "Change"}
        </Button>
      }
    >
      <div className="flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
            <span className="text-2xl font-bold">
              {a.spent} <span className="text-base font-normal text-ink/60">/ {a.per_period} {a.token}</span>
            </span>
            <span className="text-xs text-ink/60">spent this window</span>
          </div>
          <SpendBar spent={a.spent} limit={a.per_period} label={`${a.token} spent this window`} />
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-ink/60">Window ends</dt>
            <dd className="tabular-nums">{when(a.window_ends_at)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink/60">Per payment</dt>
            <dd className="tabular-nums">{a.per_transfer_cap ?? "no cap"}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink/60">Expires</dt>
            <dd className="tabular-nums">{when(a.expires_at)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink/60">Spendable now</dt>
            <dd className="font-semibold tabular-nums">{a.spendable_now}</dd>
          </div>
        </dl>
        <div>
          <p className="text-xs text-ink/60">Recipients</p>
          {a.recipients.length === 0 ? (
            <p className="text-sm">Any address</p>
          ) : (
            <ul className="mt-1 flex flex-col gap-1">
              {a.recipients.map((r) => (
                <li key={r}>
                  <code className="text-xs break-all">{r}</code>
                </li>
              ))}
            </ul>
          )}
        </div>
        {editing && (
          <div className="border-t-[1.5px] border-ink pt-5">
            <AllowanceForm
              owner={owner}
              agentId={agentId}
              agentAddress={agentAddress}
              lockToken
              submitLabel="Update in Adena"
              initial={{
                tokenKey: key,
                perPeriod: a.per_period,
                periodSec: String(a.period_seconds),
                perTxCap: a.per_transfer_cap ?? "",
                recipients: a.recipients.join("\n"),
              }}
              onDone={() => setEditing(false)}
            />
            <p className="mt-3 text-xs text-ink/60">Changing it keeps the current window and what was already spent in it.</p>
          </div>
        )}
      </div>
    </Window>
  );
}
