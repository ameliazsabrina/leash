"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { clientSetups } from "@/components/dashboard/client-snippets";
import { Snippet } from "@/components/dashboard/Snippet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ConnectedClient } from "@/server/dashboard/agents";

function ago(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function McpSetup({
  agentId,
  url,
  connected,
  revoked,
}: {
  agentId: string;
  url: string;
  connected: ConnectedClient[];
  revoked: boolean;
}) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function issue(readOnly: boolean) {
    setBusy(readOnly ? "read" : "full");
    setError(null);
    const r = await fetch(`/api/agents/${agentId}/tokens`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readOnly }),
    });
    const body = await r.json();
    setBusy(null);
    if (!r.ok) return setError(body.error ?? "Couldn't create a token.");
    setToken(body.token);
    router.refresh();
  }

  async function disconnect(c: ConnectedClient) {
    setBusy(c.id);
    setError(null);
    const r = await fetch(`/api/agents/${agentId}/connections/${c.id}?kind=${c.kind}`, { method: "DELETE" });
    setBusy(null);
    if (!r.ok) return setError("Couldn't revoke it. Try again.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-xs text-ink/60">MCP URL for this agent</p>
        <Snippet code={url} label="MCP URL" />
        <p className="text-xs text-ink/60">
          Clients that support OAuth open a consent page where you pick what they may do. Agents follow{" "}
          <a href="/SKILL.md" className="underline underline-offset-2">
            SKILL.md
          </a>
          .
        </p>
      </div>

      <ul className="flex flex-col gap-5">
        {clientSetups(url).map((s) => (
          <li key={s.client} className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold">
              {s.client}
              {s.note && <span className="ml-2 font-normal text-ink/60">{s.note}</span>}
            </p>
            <Snippet code={s.code} label={`${s.client} setup`} />
          </li>
        ))}
      </ul>

      {!revoked && (
        <div className="flex flex-col gap-3 border-t-[1.5px] border-ink pt-6">
          <p className="text-sm font-semibold">Bearer token, for clients without OAuth</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => issue(false)} disabled={busy !== null}>
              {busy === "full" ? "Creating…" : "Create token"}
            </Button>
            <Button variant="ghost" onClick={() => issue(true)} disabled={busy !== null}>
              {busy === "read" ? "Creating…" : "Create read-only token"}
            </Button>
          </div>
          {token && (
            <div className="flex flex-col gap-2 rounded-md border-[1.5px] border-ink bg-yellow p-3">
              <p className="text-xs font-semibold">Copy it now. Leash stores only a hash and can&apos;t show it again.</p>
              <Snippet code={token} label="token" />
              <Snippet
                code={`claude mcp add --transport http leash ${url} --header "Authorization: Bearer ${token}"`}
                label="Claude Code command with token"
              />
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3 border-t-[1.5px] border-ink pt-6">
        <p className="text-sm font-semibold">Connected</p>
        {connected.length === 0 ? (
          <p className="text-sm text-ink/60">Nothing connected yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-ink/15">
            {connected.map((c) => (
              <li key={`${c.kind}-${c.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="truncate text-sm font-semibold">{c.name}</span>
                  <span className="text-xs text-ink/60">
                    {c.detail} · since {ago(c.since)}
                    {c.lastUsedAt && ` · last used ${ago(c.lastUsedAt)}`}
                  </span>
                  <span className="flex flex-wrap gap-1">
                    {c.scopes.map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => disconnect(c)} disabled={busy !== null}>
                  {busy === c.id ? "…" : "Revoke"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <p role="alert" className="w-fit rounded border border-ink bg-red px-2 py-0.5 text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
