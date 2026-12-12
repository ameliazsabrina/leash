"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TxNote } from "@/components/dashboard/TxNote";
import { Button } from "@/components/ui/button";
import { AdenaError, revokeAll } from "@/lib/adena";
import type { AgentStatus } from "@/server/db/collections";

export function AgentControls({
  owner,
  agentId,
  agentAddress,
  status,
}: {
  owner: string;
  agentId: string;
  agentAddress: string;
  status: AgentStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"pause" | "revoke" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState<{ error: string | null; hash: string | null }>({ error: null, hash: null });

  async function post(path: string, body?: unknown): Promise<void> {
    const r = await fetch(`/api/agents/${agentId}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw new AdenaError((await r.json()).error ?? "Request failed.");
  }

  async function togglePause() {
    setBusy("pause");
    setNote({ error: null, hash: null });
    try {
      await post("status", { action: status === "paused" ? "resume" : "pause" });
      router.refresh();
    } catch (e) {
      setNote({ error: e instanceof Error ? e.message : "Request failed.", hash: null });
    }
    setBusy(null);
  }

  async function revoke() {
    setBusy("revoke");
    setNote({ error: null, hash: null });
    let hash: string | null = null;
    try {
      hash = await revokeAll(owner, agentAddress);
      await post("revoke");
      setNote({ error: null, hash });
      router.refresh();
    } catch (e) {
      setNote({ error: e instanceof Error ? e.message : "Revoke failed.", hash });
    }
    setBusy(null);
    setConfirming(false);
  }

  if (status === "revoked") {
    return <p className="text-sm text-ink/70">Revoked on chain. Its tokens and clients are cut off, and Spend fails even with its key.</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col items-start gap-2">
          <Button
            variant="outline"
            onClick={togglePause}
            disabled={busy !== null || status === "created"}
          >
            {busy === "pause" ? "…" : status === "paused" ? "Resume" : "Pause"}
          </Button>
          <p className="text-xs leading-relaxed text-ink/60">
            Instant and free. Leash stops signing its payments; reads still work. The allowance stays on chain.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2">
          {confirming ? (
            <div className="flex gap-2">
              <Button variant="destructive" onClick={revoke} disabled={busy !== null}>
                {busy === "revoke" ? "Waiting for Adena…" : "Revoke all allowances"}
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy !== null}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button variant="destructive" onClick={() => setConfirming(true)} disabled={busy !== null}>
              Revoke
            </Button>
          )}
          <p className="text-xs leading-relaxed text-ink/60">
            On chain, signed in Adena. Deletes every allowance, so Spend fails even with the agent&apos;s key, and cuts off
            all its clients. Can&apos;t be undone; you&apos;d create a new agent.
          </p>
        </div>
      </div>
      <TxNote state={note} done="Revoked" />
    </div>
  );
}
