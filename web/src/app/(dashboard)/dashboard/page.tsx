import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Window } from "@/app/_landing/Window";
import { CopyButton } from "@/components/dashboard/Address";
import { FaucetButton } from "@/components/dashboard/FaucetButton";
import { SpendBar } from "@/components/dashboard/SpendBar";
import { Flags, StatusBadge } from "@/components/dashboard/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { realmAddress } from "@/lib/chain";
import { formatAmount } from "@/lib/tokens";
import { requireOwner } from "@/server/auth/session";
import { overview, type FeedRow, type Overview } from "@/server/dashboard/overview";
import { env } from "@/server/env";
import { ClientPicker } from "./ClientPicker";

export const metadata: Metadata = { title: "Overview · Leash" };

export default function OverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-10">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <Body />
    </Suspense>
  );
}

async function Body() {
  const owner = await requireOwner("/dashboard");
  const data = await overview(owner);
  const base = env().APP_URL.replace(/\/+$/, "");
  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Vault</h1>
          <Badge variant="outline">{env().GNO_CHAIN_ID}</Badge>
        </div>
        <Link href="/agents/new" className={buttonVariants({ variant: "outline" })}>
          New agent
        </Link>
      </div>
      <VaultHero data={data} owner={owner} />
      <AgentsAndClients data={data} base={base} />
      <Feed rows={data.feed} hasAgents={data.agents.length > 0} />
    </div>
  );
}

function VaultHero({ data, owner }: { data: Overview; owner: string }) {
  const [main, ...rest] = data.tokens;
  const active = data.agents.filter((a) => a.status === "active").length;
  const empty = data.tokens.every((t) => t.vault === "0");
  return (
    <section
      aria-label="Vault balance"
      className="grid overflow-hidden rounded-[10px] border-[1.5px] border-ink shadow-[6px_6px_0_0_var(--color-ink)] lg:grid-cols-[1.4fr_1fr]"
    >
      <div className="flex flex-col gap-6 bg-ink p-6 text-paper sm:p-8">
        <p className="text-xs text-paper/60">In your vault</p>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
            {formatAmount(main.vault, main.decimals, 2)}
          </span>
          <span className="text-sm text-paper/70">{main.symbol}</span>
          {rest.map((t) => (
            <span key={t.key} className="text-sm text-paper/70 tabular-nums">
              · <span className="text-yellow">{formatAmount(t.vault, t.decimals, 2)}</span> {t.symbol}
            </span>
          ))}
        </div>
        <p className="max-w-md text-sm leading-relaxed text-paper/80">
          {empty
            ? "Empty. Deposit first: agents can only spend what the vault holds, and never more than their allowance."
            : active === 0
              ? "No agent can spend from it yet. Create an agent and sign its allowance."
              : `${active} ${active === 1 ? "agent draws" : "agents draw"} from this balance, each within its own allowance.`}
        </p>
        {active > 0 && (
          <dl className="flex flex-wrap gap-x-8 gap-y-2 border-t border-paper/20 pt-4 text-xs">
            {data.tokens
              .filter((t) => t.spentThisWindow !== "0")
              .map((t) => (
                <div key={t.key}>
                  <dt className="text-paper/60">Spent in current windows</dt>
                  <dd className="mt-0.5 text-sm tabular-nums">
                    {formatAmount(t.spentThisWindow, t.decimals)} {t.symbol}
                  </dd>
                </div>
              ))}
            <div>
              <dt className="text-paper/60">Connected clients</dt>
              <dd className="mt-0.5 text-sm tabular-nums">{data.clients}</dd>
            </div>
          </dl>
        )}
      </div>
      <div className="flex flex-col gap-5 bg-white p-6 sm:p-8">
        <p className="text-xs text-ink/60">Deposit</p>
        <div className="flex items-center gap-2 rounded-md border-[1.5px] border-ink bg-paper pl-3">
          <code className="min-w-0 flex-1 truncate text-sm" title={realmAddress}>
            {realmAddress}
          </code>
          <CopyButton value={realmAddress} label="Copy vault realm address" />
        </div>
        <p className="text-sm leading-relaxed text-ink/70">
          That&apos;s the vault realm. Don&apos;t send coins to it directly: deposit through Leash so Adena credits them to
          your vault. Only your wallet can withdraw.
        </p>
        <dl className="grid grid-cols-2 gap-3 text-xs">
          {data.tokens.map((t) => (
            <div key={t.key}>
              <dt className="text-ink/60">{t.symbol} in your wallet</dt>
              <dd className="mt-0.5 text-sm tabular-nums">{formatAmount(t.wallet, t.decimals, 2)}</dd>
            </div>
          ))}
        </dl>
        {data.tokens
          .filter((t) => t.faucet)
          .map((t) => (
            <FaucetButton key={t.key} owner={owner} token={t} />
          ))}
        <div className="mt-auto flex flex-wrap gap-3">
          <Link href="/vault" className={buttonVariants()}>
            Deposit
          </Link>
          <Link href="/vault" className={buttonVariants({ variant: "outline" })}>
            Withdraw
          </Link>
        </div>
        <p className="text-xs text-ink/50">
          Signed in as <code title={owner}>{owner.slice(0, 8)}…{owner.slice(-6)}</code>
        </p>
      </div>
    </section>
  );
}

function AgentsAndClients({ data, base }: { data: Overview; base: string }) {
  const live = data.agents.filter((a) => a.status !== "revoked");
  return (
    <section aria-labelledby="h-agents" className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <h2 id="h-agents" className="text-lg font-bold tracking-tight">
          Agents
        </h2>
        <Badge variant="outline">{live.length}</Badge>
      </div>
      <div className="card grid overflow-hidden lg:grid-cols-2">
        <div className="flex flex-col gap-5 border-b-[1.5px] border-ink p-6 lg:border-r-[1.5px] lg:border-b-0">
          {live.length === 0 ? (
            <>
              <p className="text-xs text-ink/60">No agents yet</p>
              <h3 className="text-xl font-bold tracking-tight">Give your first agent a budget</h3>
              <p className="text-sm leading-relaxed text-ink/70">
                An agent gets its own address and an allowance you sign in Adena: so much per period, a cap per payment, and
                who it may pay. Connect Claude, Cursor, Codex or any MCP client to it, and the realm refuses anything over
                the limit.
              </p>
              <Link href="/agents/new" className={buttonVariants({ className: "w-fit" })}>
                Create an agent
              </Link>
            </>
          ) : (
            <ul className="flex flex-col divide-y divide-ink/15">
              {live.map((a) => {
                const al = a.allowances[0];
                return (
                  <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                    <Link href={`/agents/${a.id}`} className="group flex flex-col gap-2">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold group-hover:underline group-hover:underline-offset-2">{a.name}</span>
                        <StatusBadge status={a.status} />
                        <Flags flags={a.flags} />
                      </span>
                      {al ? (
                        <>
                          <span className="flex justify-between text-xs tabular-nums text-ink/70">
                            <span>
                              {al.spent} / {al.per_period} {al.token} this window
                            </span>
                            <span>
                              gas {a.gas} · {a.clients} {a.clients === 1 ? "client" : "clients"}
                            </span>
                          </span>
                          <SpendBar spent={al.spent} limit={al.per_period} label={`${a.name} ${al.token} spent this window`} />
                        </>
                      ) : (
                        <span className="text-xs text-ink/60">No allowance on chain yet. Open it to set one.</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <Checklist data={data} />
        </div>
        <div id="connect" className="flex flex-col gap-4 p-6">
          <p className="text-xs text-ink/60">Connect a client</p>
          <ClientPicker base={base} agents={live.map((a) => ({ id: a.id, name: a.name }))} />
        </div>
      </div>
    </section>
  );
}

function Checklist({ data }: { data: Overview }) {
  const live = data.agents.filter((a) => a.status !== "revoked");
  const firstAgent = live[0];
  const steps = [
    { done: data.tokens.some((t) => t.vault !== "0"), label: "Deposit into your vault", href: "/vault" },
    { done: live.length > 0, label: "Create an agent", href: "/agents/new" },
    {
      done: live.some((a) => a.allowances.length > 0),
      label: "Sign its allowance in Adena",
      href: firstAgent ? `/agents/${firstAgent.id}` : "/agents/new",
    },
    {
      done: live.some((a) => a.allowances.length > 0 && !a.flags.includes("low_gas")),
      label: "Give it at least 1 GNOT for fees",
      href: firstAgent ? `/agents/${firstAgent.id}` : "/agents/new",
    },
    { done: data.clients > 0, label: "Connect a client", href: "#connect" },
  ];
  const left = steps.filter((s) => !s.done).length;
  if (left === 0) return null;
  return (
    <div className="mt-auto flex flex-col gap-3 border-t-[1.5px] border-ink pt-5">
      <p className="text-xs text-ink/60">
        Setup · {steps.length - left} of {steps.length} done
      </p>
      <ol className="flex flex-col gap-2">
        {steps.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5 text-sm">
            <span
              aria-hidden
              className={`inline-flex size-5 shrink-0 items-center justify-center rounded-sm border border-ink text-[0.6875rem] ${s.done ? "bg-ink text-paper" : "bg-white"}`}
            >
              {s.done ? "✓" : ""}
            </span>
            {s.done ? (
              <span className="text-ink/50 line-through decoration-ink/30">
                {s.label}
                <span className="sr-only"> (done)</span>
              </span>
            ) : (
              <Link href={s.href} className="underline-offset-2 hover:underline">
                {s.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

const RESULT: Record<string, "secondary" | "outline" | "destructive"> = {
  confirmed: "secondary",
  refused: "destructive",
  failed: "destructive",
};

function Feed({ rows, hasAgents }: { rows: FeedRow[]; hasAgents: boolean }) {
  return (
    <section aria-labelledby="h-feed" className="flex flex-col gap-4">
      <h2 id="h-feed" className="text-lg font-bold tracking-tight">
        Latest payments
      </h2>
      {rows.length === 0 ? (
        <Window title="payments">
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <p className="font-semibold">No payments yet</p>
            <p className="max-w-md text-sm leading-relaxed text-ink/60">
              {hasAgents
                ? "Ask a connected client to pay someone on the allowlist. Payments show here, and so do refusals, with the realm's reason."
                : "Once an agent is connected, every payment it makes or tries to make shows here."}
            </p>
          </div>
        </Window>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b-[1.5px] border-ink text-xs">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">When</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Agent</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Amount</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">To</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Result</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Memo</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-ink/10 last:border-0">
                  <td className="px-4 py-2.5 whitespace-nowrap text-xs text-ink/70 tabular-nums">
                    {new Date(r.at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" })} UTC
                  </td>
                  <td className="px-4 py-2.5">
                    <Link href={`/agents/${r.agentId}`} className="underline-offset-2 hover:underline">
                      {r.agentName}
                    </Link>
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
                    <Badge variant={RESULT[r.status] ?? "outline"}>
                      {r.status === "confirmed" ? "✓ paid" : r.status === "refused" && r.code ? r.code : r.status}
                    </Badge>
                  </td>
                  <td className="max-w-56 truncate px-4 py-2.5 text-xs text-ink/70">{r.memo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
