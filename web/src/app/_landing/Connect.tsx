"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ClientLogo, type Client } from "./ClientLogo";
import { SectionHead } from "./Window";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Snippets show the origin the visitor is on; the prerendered HTML falls back to production.
const PRODUCTION_ORIGIN = "https://leash-web.leash-app.workers.dev";
const subscribe = () => () => {};
const getOrigin = () => window.location.origin;
const getServerOrigin = () => PRODUCTION_ORIGIN;

type ClientSetup = { name: string; logo: Client; where: string; before: string; after?: string };

/** Each snippet is `before`, then the agent's MCP URL, then `after`. */
const CLIENTS: ClientSetup[] = [
  {
    name: "Claude Code",
    logo: "claudeCode",
    where: "In a terminal",
    before: "claude mcp add --transport http leash ",
  },
  {
    name: "Claude app",
    logo: "claude",
    where: "Settings → Connectors → Add custom connector, then paste",
    before: "",
  },
  {
    name: "Cursor",
    logo: "cursor",
    where: "~/.cursor/mcp.json",
    before: '{\n  "mcpServers": {\n    "leash": { "url": "',
    after: '" }\n  }\n}',
  },
  {
    name: "Codex",
    logo: "codex",
    where: "~/.codex/config.toml",
    before: '[mcp_servers.leash]\nurl = "',
    after: '"',
  },
  {
    name: "Other",
    logo: "mcp",
    where: "Clients that only speak stdio",
    before: "npx mcp-remote ",
  },
];

/** Center of a tile, as a percentage of the row. */
const tileX = (i: number) => ((i + 0.5) / CLIENTS.length) * 100;

/** Leash from a tile at `x` to the middle of the card. `drop` is how far it has been let down. */
const leashPath = ({ x, drop }: { x: number; drop: number }) => {
  const end = x + (50 - x) * drop;
  return `M${x} 0C${x} ${70 * drop} ${end} ${30 * drop} ${end} ${100 * drop}`;
};

const HIGHLIGHT = { backgroundSize: "0% 100%" };
const HIGHLIGHTED = { backgroundSize: "100% 100%" };

export function Connect() {
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const leash = useRef({ x: tileX(0), drop: 1 });
  const intro = useRef<gsap.core.Timeline | null>(null);
  const base = useId();
  const origin = useSyncExternalStore(subscribe, getOrigin, getServerOrigin);
  const url = `${origin}/api/mcp/a/YOUR_AGENT_ID`;
  const client = CLIENTS[active];

  const drawLeash = () => {
    root.current?.querySelector("[data-leash]")?.setAttribute("d", leashPath(leash.current));
    const collar = root.current?.querySelector<HTMLElement>("[data-collar]");
    if (collar) collar.style.transform = `translateX(${leash.current.x}%)`;
  };

  const { contextSafe } = useGSAP(
    () => {
      drawLeash();
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap
          .timeline({ paused: true })
          .from("[data-tile]", { y: 32, opacity: 0, duration: 0.4, stagger: 0.07, ease: "back.out(1.6)" })
          .fromTo(
            leash.current,
            { drop: 0 },
            { drop: 1, duration: 0.45, ease: "power2.in", onUpdate: drawLeash },
          )
          .from("[data-clip]", { scale: 0, duration: 0.3, ease: "back.out(3)" })
          .fromTo("[data-card]", { y: 0 }, { y: 6, duration: 0.09, repeat: 1, yoyo: true, ease: "power2.out" }, "<")
          .fromTo("[data-url]", HIGHLIGHT, { ...HIGHLIGHTED, duration: 0.45, ease: "power2.out" });
        drawLeash();
        intro.current = tl;
        ScrollTrigger.create({
          trigger: "[data-tiles]",
          start: "top 75%",
          once: true,
          onEnter: () => tl.play(),
        });
        return () => {
          intro.current = null;
          leash.current.drop = 1;
          drawLeash();
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const swingTo = (next: number) => {
    intro.current?.progress(1);

    const x = tileX(next);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      leash.current.x = x;
      drawLeash();
      return;
    }
    gsap.to(leash.current, { x, duration: 0.8, ease: "elastic.out(1, 0.55)", overwrite: true, onUpdate: drawLeash });
    gsap.fromTo(
      tabs.current[next]!.querySelector("svg"),
      { y: 0 },
      { y: 7, duration: 0.1, delay: 0.12, repeat: 1, yoyo: true, ease: "power2.out", overwrite: true },
    );
    gsap.fromTo("[data-url]", HIGHLIGHT, { ...HIGHLIGHTED, duration: 0.45, ease: "power2.out", overwrite: true });
  };

  const select = (next: number) => {
    if (next === active) return;
    setActive(next);
    contextSafe(() => swingTo(next))();
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + CLIENTS.length) % CLIENTS.length;
    select(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="connect" aria-labelledby="connect-title" className="on-dark scroll-mt-14 overflow-x-clip">
      <div ref={root} className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 md:py-24">
        <SectionHead dark id="connect-title" title="Paste" mark="one URL." />

        <div className="mx-auto mt-12 max-w-4xl">
          <div
            data-tiles
            role="tablist"
            aria-label="MCP clients"
            onKeyDown={onKey}
            className="grid grid-cols-5"
          >
            {CLIENTS.map((c, i) => (
              <div key={c.name} data-tile role="presentation" className="px-1 sm:px-2.5">
                <button
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  id={`${base}-tab-${i}`}
                  role="tab"
                  type="button"
                  aria-selected={i === active}
                  aria-controls={`${base}-panel`}
                  tabIndex={i === active ? 0 : -1}
                  onClick={() => select(i)}
                  className="flex h-24 w-full flex-col items-center justify-center gap-2.5 rounded-[10px] border-[1.5px] border-paper/50 text-xs font-semibold leading-tight transition-colors duration-150 hover:border-paper focus-visible:-outline-offset-6! aria-selected:border-yellow aria-selected:bg-yellow aria-selected:text-ink sm:h-32 sm:gap-4 sm:text-sm"
                >
                  <ClientLogo client={c.logo} className="size-7 sm:size-10" />
                  <span className="max-sm:flex max-sm:h-7 max-sm:items-center">{c.name}</span>
                </button>
              </div>
            ))}
          </div>

          <div aria-hidden="true" className="relative h-16 sm:h-20">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
              fill="none"
            >
              <path
                data-leash
                d={leashPath({ x: tileX(0), drop: 1 })}
                stroke="var(--color-yellow)"
                strokeWidth="5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <div data-collar className="absolute inset-x-0 top-0" style={{ transform: `translateX(${tileX(0)}%)` }}>
              <span className="absolute -left-2.5 -top-2.5 size-5 rounded-full border-[5px] border-yellow bg-ink" />
            </div>
            <span
              data-clip
              className="absolute -bottom-3 left-1/2 z-10 -ml-3 size-6 rounded-full border-[1.5px] border-ink bg-yellow"
            />
          </div>

          <div data-card className="card overflow-hidden">
            <p className="flex min-h-11 items-center border-b-[1.5px] border-ink px-4 py-3 text-xs text-ink/70">
              {client.where}
            </p>
            <div
              id={`${base}-panel`}
              role="tabpanel"
              aria-labelledby={`${base}-tab-${active}`}
            >
              <Snippet code={`${client.before}${url}${client.after ?? ""}`}>
                {client.before}
                <span
                  data-url
                  className="bg-linear-to-r from-yellow to-yellow bg-no-repeat py-0.5 [background-size:100%_100%]"
                >
                  {url}
                </span>
                {client.after}
              </Snippet>
            </div>
          </div>

          <p className="mt-12 text-center text-sm">Or paste this into a chat with any agent:</p>
          <div className="card mt-3 overflow-hidden">
            <Snippet code={`Read ${origin}/SKILL.md and connect to Leash.`} />
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-3 text-center">
            <p className="text-sm leading-relaxed text-paper/80">
              You get the URL when you create an agent in the dashboard.
            </p>
            <Link href="/dashboard" className="inline-flex min-h-11 items-center text-sm font-semibold text-yellow underline underline-offset-4 hover:decoration-2">
              Open the dashboard
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** `children` is the styled version of `code`; Copy always takes `code`. */
function Snippet({ code, children = code }: { code: string; children?: ReactNode }) {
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
      <pre className="min-w-0 flex-1 overflow-x-auto py-2 text-sm leading-relaxed max-sm:whitespace-pre-wrap max-sm:break-all">
        <code>{children}</code>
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
