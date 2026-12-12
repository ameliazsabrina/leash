"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function short(addr: string): string {
  return addr.length > 16 ? `${addr.slice(0, 8)}…${addr.slice(-6)}` : addr;
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : label}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded hover:bg-ink/5"
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
    </button>
  );
}

export function Address({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <code title={value} className="text-xs">
        {short(value)}
      </code>
      <CopyButton value={value} label="Copy address" />
    </span>
  );
}
