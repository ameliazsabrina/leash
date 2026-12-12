import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Window } from "@/app/_landing/Window";
import { Address } from "@/components/dashboard/Address";
import { AllowanceForm } from "@/components/dashboard/AllowanceForm";
import { GasTopUp } from "@/components/dashboard/GasTopUp";
import { Flags, StatusBadge } from "@/components/dashboard/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { gnowebAgentUrl } from "@/lib/chain";
import { requireOwner } from "@/server/auth/session";
import { agentDetail, type AgentDetail } from "@/server/dashboard/agents";
import { env } from "@/server/env";
import { AgentControls } from "./AgentControls";
import { AllowancePanel } from "./AllowancePanel";
import { McpSetup } from "./McpSetup";

export const metadata: Metadata = { title: "Agent · Leash" };

export const instant = false;

export default async function AgentPage({ params }: PageProps<"/agents/[id]">) {
  const { id } = await params;
  const owner = await requireOwner(`/agents/${id}`);
  const agent = await agentDetail(owner, id);
  if (!agent) notFound();
  const url = `${env().APP_URL.replace(/\/+$/, "")}/api/mcp/a/${agent.id}`;
  const revoked = agent.status === "revoked";

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <Link href="/agents" className="w-fit text-[0.8125rem] text-ink/60 hover:text-ink">
          ← agents
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{agent.name}</h1>
          <StatusBadge status={agent.status} />
          <Flags flags={agent.flags} />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink/70">
          <Address value={agent.address} />
          <a href={gnowebAgentUrl(agent.address)} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            View on gnoweb
          </a>
        </div>
        {agent.status === "paused" && (
          <p role="status" className="w-fit rounded border border-ink bg-yellow px-3 py-1.5 text-sm">
            {agent.pausedReason === "refusal_streak"
              ? "Paused after 5 refused payments in 10 minutes. Check the activity below, then resume."
              : "Paused. Leash won't sign its payments until you resume."}
          </p>
        )}
      </div>

      <section aria-labelledby="h-allowance" className="flex flex-col gap-4">
        <h2 id="h-allowance" className="label"># allowance</h2>
        {agent.allowances.length > 0 ? (
          <div className="grid gap-6 lg:grid-cols-2">
            {agent.allowances.map((a) => (
              <AllowancePanel key={a.token} owner={owner} agentId={agent.id} agentAddress={agent.address} allowance={a} />
            ))}
          </div>
        ) : revoked ? (
          <p className="text-sm text-ink/70">No allowance. This agent is revoked.</p>
        ) : (
          <Window title="set an allowance" aside="signed in Adena">
            <div className="p-5">
              <AllowanceForm owner={owner} agentId={agent.id} agentAddress={agent.address} submitLabel="Set allowance in Adena" />
            </div>
          </Window>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="h-controls" className="flex flex-col gap-4">
          <h2 id="h-controls" className="label"># stop it</h2>
          <Window title="pause or revoke">
            <div className="p-5">
              <AgentControls owner={owner} agentId={agent.id} agentAddress={agent.address} status={agent.status} />
            </div>
          </Window>
        </section>
        <section aria-labelledby="h-gas" className="flex flex-col gap-4">
          <h2 id="h-gas" className="label"># gas</h2>
          <Window title="fees" aside={`${agent.gas} GNOT`}>
            <div className="p-5">
              {revoked ? (
                <p className="text-sm text-ink/70">{agent.gas} GNOT left on the agent&apos;s address.</p>
              ) : (
                <GasTopUp owner={owner} agentAddress={agent.address} initial="2" />
              )}
            </div>
          </Window>
        </section>
      </div>

      <section aria-labelledby="h-activity" className="flex flex-col gap-4">
        <h2 id="h-activity" className="label"># activity</h2>
        <Activity rows={agent.activity} />
      </section>

      <section aria-labelledby="h-mcp" className="flex flex-col gap-4">
        <h2 id="h-mcp" className="label"># connect a client</h2>
        <Window title="mcp setup">
          <div className="p-5">
            <McpSetup agentId={agent.id} url={url} connected={agent.connected} revoked={revoked} />
          </div>
        </Window>
      </section>
    </div>
  );
}

const STATUS_BADGE: Record<string, "secondary" | "outline" | "destructive"> = {
  confirmed: "secondary",
  refused: "destructive",
  failed: "destructive",
  unknown: "outline",
  pending: "outline",
};

function Activity({ rows }: { rows: AgentDetail["activity"] }) {
  if (rows.length === 0) {
    return (
      <Window title="no payments yet">
        <p className="p-5 text-sm text-ink/60">Payments and refusals show up here as the agent makes them.</p>
      </Window>
    );
  }
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="border-b-[1.5px] border-ink text-xs">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-semibold">When</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Amount</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">To</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Result</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Memo</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.at}-${i}`} className="border-b border-ink/10 last:border-0">
              <td className="px-4 py-2.5 whitespace-nowrap text-xs text-ink/70 tabular-nums">
                {new Date(r.at).toLocaleString(undefined, { dateStyle: "short", timeStyle: "medium" })}
              </td>
              <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">
                {r.amount} {r.token}
              </td>
              <td className="px-4 py-2.5">
                <code className="text-xs" title={r.to}>
                  {r.to.slice(0, 8)}…{r.to.slice(-6)}
                </code>
              </td>
              <td className="px-4 py-2.5">
                <span className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={STATUS_BADGE[r.status] ?? "outline"}>
                    {r.status === "refused" && r.code ? r.code : r.status === "confirmed" ? "✓ paid" : r.status}
                  </Badge>
                  {r.tx_link ? (
                    <a href={r.tx_link} target="_blank" rel="noreferrer" className="text-xs underline underline-offset-2">
                      tx
                    </a>
                  ) : (
                    r.tx_hash && <code className="text-xs text-ink/60">{r.tx_hash.slice(0, 8)}</code>
                  )}
                </span>
              </td>
              <td className="max-w-56 truncate px-4 py-2.5 text-xs text-ink/70">{r.memo}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
