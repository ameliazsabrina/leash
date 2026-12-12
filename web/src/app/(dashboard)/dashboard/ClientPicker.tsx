"use client";

import Link from "next/link";
import { useState } from "react";
import { Snippet } from "@/components/dashboard/Snippet";
import { Choice } from "@/components/dashboard/Choice";
import { clientSetups } from "@/components/dashboard/client-snippets";

export function ClientPicker({ base, agents }: { base: string; agents: { id: string; name: string }[] }) {
  const [agentId, setAgentId] = useState(agents[0]?.id ?? "");
  const [picked, setPicked] = useState("claude-code");
  const url = `${base}/api/mcp/a/${agentId || "<agent-id>"}`;
  const setups = clientSetups(url);
  const active = setups.find((s) => s.id === picked) ?? setups[0];

  return (
    <div className="flex flex-col gap-4">
      {agents.length > 1 && (
        <div className="flex items-center gap-3">
          <label htmlFor="pick-agent" className="shrink-0 text-xs text-ink/60">
            Connect as
          </label>
          <div className="w-full max-w-60">
            <Choice id="pick-agent" options={agents.map((a) => ({ value: a.id, label: a.name }))} value={agentId} onChange={setAgentId} />
          </div>
        </div>
      )}
      <div role="radiogroup" aria-label="Client" className="grid gap-2 sm:grid-cols-2">
        {setups.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={picked === s.id}
            onClick={() => setPicked(s.id)}
            className={`flex min-h-14 flex-col items-start justify-center rounded-md border-[1.5px] border-ink px-3 py-2 text-left transition-colors duration-150 ${
              picked === s.id ? "bg-ink text-paper" : "bg-white hover:bg-ink/5"
            }`}
          >
            <span className="text-sm font-semibold">{s.client}</span>
            <span className={`text-xs ${picked === s.id ? "text-paper/70" : "text-ink/60"}`}>{s.surfaces}</span>
          </button>
        ))}
      </div>
      {agents.length === 0 ? (
        <p className="text-sm text-ink/70">
          Each client connects as one agent, with that agent&apos;s budget.{" "}
          <Link href="/agents/new" className="underline underline-offset-2">
            Create an agent
          </Link>{" "}
          to get its URL.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {active.note && <p className="text-xs text-ink/60">{active.note}</p>}
          <Snippet code={active.code} label={`${active.client} setup`} />
          <p className="text-xs text-ink/60">
            The client opens a consent page where you pick what it may do. Bearer tokens are on the{" "}
            <Link href={`/agents/${agentId}`} className="underline underline-offset-2">
              agent page
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
