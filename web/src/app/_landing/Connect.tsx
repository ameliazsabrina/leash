"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { SectionHead } from "./Window";

// Snippets show the origin the visitor is on; the prerendered HTML falls back to production.
const PRODUCTION_ORIGIN = "https://leash-web.leash-app.workers.dev";
const subscribe = () => () => {};
const getOrigin = () => window.location.origin;
const getServerOrigin = () => PRODUCTION_ORIGIN;

const clientsFor = (url: string) => [
  {
    name: "Claude Code",
    where: "In a terminal",
    code: `claude mcp add --transport http leash ${url}`,
  },
  {
    name: "Claude app",
    where: "Settings → Connectors → Add custom connector, then paste",
    code: url,
  },
  {
    name: "Cursor",
    where: "~/.cursor/mcp.json",
    code: `{\n  "mcpServers": {\n    "leash": {\n      "url": "${url}"\n    }\n  }\n}`,
  },
  {
    name: "Codex",
    where: "~/.codex/config.toml",
    code: `[mcp_servers.leash]\nurl = "${url}"`,
  },
  {
    name: "Other",
    where: "Clients that only speak stdio",
    code: `npx mcp-remote ${url}`,
  },
];

const STEPS = [
  "Create an agent in the dashboard and sign its allowance in Adena.",
  "Paste the agent's MCP URL into Claude, Cursor, Codex or any MCP client.",
  "Ask the agent to pay. A refusal comes back with the realm's error code.",
];

export function Connect() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const origin = useSyncExternalStore(subscribe, getOrigin, getServerOrigin);
  const clients = clientsFor(`${origin}/api/mcp/a/YOUR_AGENT_ID`);
  const client = clients[active];

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + clients.length) % clients.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="connect" className="scroll-mt-14">
      <div className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 md:py-24">
        <SectionHead title="Paste" mark="one URL." />

        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step} className="card flex gap-3 p-4 text-sm leading-relaxed">
              <span className="flex size-6 shrink-0 items-center justify-center rounded border-[1.5px] border-ink bg-yellow text-xs font-bold">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        <div className="card mt-10 overflow-hidden">
          <div className="flex flex-wrap items-stretch justify-between border-b-[1.5px] border-ink">
            <div role="tablist" aria-label="MCP clients" onKeyDown={onKey} className="flex overflow-x-auto">
              {clients.map((c, i) => (
                <button
                  key={c.name}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  id={`${base}-tab-${i}`}
                  role="tab"
                  type="button"
                  aria-selected={i === active}
                  aria-controls={`${base}-panel`}
                  tabIndex={i === active ? 0 : -1}
                  onClick={() => setActive(i)}
                  className="label min-h-11 shrink-0 border-r-[1.5px] border-ink px-4 transition-colors duration-150 hover:bg-paper aria-selected:bg-yellow"
                >
                  {c.name}
                </button>
              ))}
            </div>
            <p className="flex min-h-11 items-center px-4 text-xs text-ink/60">{client.where}</p>
          </div>
          <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${active}`}>
            <Snippet code={client.code} />
          </div>
        </div>

        <p className="mt-10 text-center text-sm">Or paste this into a chat with any agent:</p>
        <div className="card mt-3 overflow-hidden">
          <Snippet code={`Read ${origin}/SKILL.md and connect to Leash.`} />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-center">
          <p className="text-sm leading-relaxed text-ink/70">You get the URL when you create an agent in the dashboard.</p>
          <Link href="/dashboard" className="btn bg-yellow text-ink">
            Open the dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}

function Snippet({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-start gap-3 p-4">
      <pre className="min-w-0 flex-1 overflow-x-auto py-2 text-sm leading-relaxed">
        <code>{code}</code>
      </pre>
      <button type="button" onClick={copy} className="btn shrink-0 bg-white text-xs">
        {copied ? "Copied" : "Copy"}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </div>
  );
}
