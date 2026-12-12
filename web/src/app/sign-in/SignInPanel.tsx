"use client";

import { useState } from "react";
import { Window } from "@/app/_landing/Window";
import { AdenaError, connect, hasAdena, signArbitrary } from "@/lib/adena";
import { chainId } from "@/lib/chain";

type Step = "idle" | "connecting" | "signing" | "checking";

const LABEL: Record<Step, string> = {
  idle: "Connect Adena",
  connecting: "Waiting for Adena…",
  signing: "Sign the message in Adena…",
  checking: "Checking signature…",
};

function safeNext(next: string | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/dashboard";
  return next;
}

export function SignInPanel({ next }: { next?: string }) {
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setError(null);
    try {
      if (!hasAdena()) throw new AdenaError("Adena isn't installed in this browser. Install it from adena.app, then reload.");
      setStep("connecting");
      const address = await connect();
      const n = await fetch("/api/auth/nonce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      if (!n.ok) throw new AdenaError((await n.json()).error ?? "Couldn't start sign-in.");
      const { nonce, message } = (await n.json()) as { nonce: string; message: string };
      setStep("signing");
      const proof = await signArbitrary(address, message);
      setStep("checking");
      const v = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, nonce, proof }),
      });
      if (!v.ok) throw new AdenaError((await v.json()).error ?? "Sign-in failed.");
      window.location.assign(safeNext(next));
    } catch (e) {
      setStep("idle");
      setError(e instanceof AdenaError ? e.message : "Something went wrong. Try again.");
    }
  }

  const busy = step !== "idle";

  return (
    <Window title="sign in" aside={chainId} className="w-full max-w-md">
      <div className="space-y-5 p-6">
        <h1 className="text-xl font-bold tracking-tight">Sign in with your Gno.land wallet</h1>
        <p className="text-sm leading-relaxed text-ink/70">
          Adena asks you to sign a short message. It proves you hold the address and sends no transaction.
        </p>
        <button type="button" onClick={signIn} disabled={busy} className="btn w-full bg-yellow">
          {LABEL[step]}
        </button>
        <p role="status" aria-live="polite" className="min-h-5 text-sm">
          {error && <span className="rounded border border-ink bg-red px-2 py-0.5">{error}</span>}
        </p>
        <p className="text-xs text-ink/60">
          No Adena?{" "}
          <a href="https://www.adena.app" target="_blank" rel="noreferrer" className="underline underline-offset-2">
            Get it at adena.app
          </a>
        </p>
      </div>
    </Window>
  );
}
