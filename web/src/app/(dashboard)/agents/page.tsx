import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Window } from "@/app/_landing/Window";
import { PageHead } from "@/components/dashboard/PageHead";
import { SpendBar } from "@/components/dashboard/SpendBar";
import { Flags, StatusBadge } from "@/components/dashboard/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOwner } from "@/server/auth/session";
import { listAgents } from "@/server/dashboard/agents";

export const metadata: Metadata = { title: "Agents · Leash" };

export default function AgentsPage() {
  return (
    <>
      <PageHead eyebrow="agents" title="Your agents">
        <Link href="/agents/new" className={buttonVariants()}>
          New agent
        </Link>
      </PageHead>
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <AgentList />
      </Suspense>
    </>
  );
}

async function AgentList() {
  const owner = await requireOwner("/agents");
  const agents = await listAgents(owner);
  if (agents.length === 0) {
    return (
      <Window title="no agents yet">
        <div className="flex flex-col items-start gap-4 p-6">
          <p className="max-w-lg text-sm leading-relaxed text-ink/70">
            An agent gets its own address and a budget you set. Connect it to Claude, Cursor or any MCP client and it can
            pay within that budget, nothing more.
          </p>
          <Link href="/agents/new" className={buttonVariants()}>
            Create your first agent
          </Link>
        </div>
      </Window>
    );
  }
  return (
    <ul className="grid gap-6 md:grid-cols-2">
      {agents.map((a) => (
        <li key={a.id}>
          <Link
            href={`/agents/${a.id}`}
            className="card block overflow-hidden transition-[translate,box-shadow] duration-150 ease-out hover:translate-x-px hover:translate-y-px hover:shadow-[5px_5px_0_0_var(--color-ink)]"
          >
            <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-ink px-4 py-2.5">
              <span className="truncate font-semibold">{a.name}</span>
              <span className="flex shrink-0 flex-wrap justify-end gap-1.5">
                <StatusBadge status={a.status} />
                <Flags flags={a.flags} />
              </span>
            </div>
            <div className="flex flex-col gap-4 p-4">
              <p className="truncate text-xs text-ink/60" title={a.address}>
                {a.address}
              </p>
              {a.allowances.length === 0 ? (
                <p className="text-sm text-ink/60">
                  {a.status === "revoked" ? "Revoked. It can't spend." : "No allowance on chain yet."}
                </p>
              ) : (
                a.allowances.map((al) => (
                  <div key={al.token} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span>
                        {al.spent} / {al.per_period} {al.token} this window
                      </span>
                      <span className="text-ink/60">cap {al.per_transfer_cap ?? "none"}</span>
                    </div>
                    <SpendBar spent={al.spent} limit={al.per_period} label={`${al.token} spent this window`} />
                  </div>
                ))
              )}
              <p className="text-xs text-ink/60 tabular-nums">
                gas {a.gas} GNOT · {a.clients} {a.clients === 1 ? "client" : "clients"}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
