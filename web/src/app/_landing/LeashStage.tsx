"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TOKENS, createLeashScene, type Bubble, type LeashScene, type Token } from "./leashScene";
import { Status } from "./Window";

gsap.registerPlugin(useGSAP);

/** An agent on a leash. The leash is its daily allowance, and the vault holds the other end. */
export function LeashStage({ onTaut }: { onTaut: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<LeashScene | null>(null);
  const [token, setToken] = useState<Token>("GNOT");
  const [spent, setSpent] = useState(0);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  // The intro plays silently for screen readers; their own payments are announced.
  const [touched, setTouched] = useState(false);

  const { limit, pay } = TOKENS[token];

  const taut = useRef(onTaut);
  useEffect(() => {
    taut.current = onTaut;
  });

  useGSAP(
    () => {
      const s = createLeashScene(stage.current!, {
        onSpent: setSpent,
        onBubble: setBubble,
        onTaut: () => taut.current(),
      });
      scene.current = s;
      return () => {
        s.destroy();
        scene.current = null;
      };
    },
    { scope: stage },
  );

  return (
    <div className="w-full">
      <p className="sr-only">
        An agent called shopper is on a leash held by your vault realm. The leash is its allowance,
        10 GNOT a day. It pays 3 GNOT, then 4 GNOT. Another 4 GNOT would pass the limit, so the
        realm refuses with ErrOverLimit and the leash pulls it back.
      </p>

      <div
        ref={stage}
        aria-hidden="true"
        className="relative h-52 border-b-[1.5px] border-paper text-left font-mono tracking-[-0.03em] [--agent:4.25rem] [--gap:1rem] [--over:2.25rem] [--post:4.75rem] sm:h-64 sm:[--agent:7rem] sm:[--gap:3rem] sm:[--over:6rem] sm:[--post:10.5rem]"
      >
        <div className="absolute bottom-0 left-0 flex h-28 w-(--post) flex-col justify-end rounded-t-[10px] border-[1.5px] border-b-0 border-ink bg-yellow p-2 text-ink sm:h-44 sm:p-4">
          <p className="text-xs font-bold leading-tight sm:text-lg">your vault realm</p>
          <p className="mt-1 text-xs text-ink/70 max-sm:hidden">holds the funds</p>
        </div>

        <div
          data-part="limit"
          className="absolute bottom-0 right-(--over) h-[92%] origin-bottom border-l-2 border-dashed border-paper"
        >
          <span className="absolute right-0 top-0 whitespace-nowrap border-[1.5px] border-ink bg-paper px-2 py-1 text-xs font-bold text-ink">
            {limit} {token} a day
          </span>
        </div>

        <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none">
          <path data-part="rope" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        <div
          data-part="reel"
          className="absolute bottom-14 left-[calc(var(--post)-1.5rem)] size-9 sm:bottom-20 sm:left-[calc(var(--post)-3rem)] sm:size-18"
        >
          <svg viewBox="0 0 72 72" className="size-full" fill="none" stroke="var(--color-ink)" strokeWidth="5">
            <circle cx="36" cy="36" r="31" fill="var(--color-paper)" />
            <path d="M36 5v62M9 20.5l54 31M9 51.5l54-31" />
            <circle cx="36" cy="36" r="10" fill="var(--color-ink)" />
          </svg>
        </div>

        <div
          data-part="agent"
          className="absolute bottom-0 left-[calc(var(--post)+var(--gap))] flex w-(--agent) cursor-grab touch-pan-y select-none flex-col items-center active:cursor-grabbing"
        >
          <div className="absolute bottom-full left-1/2 mb-3 -translate-x-1/2">
            <div data-part="bubble" className="origin-bottom whitespace-nowrap">
              {bubble &&
                (bubble.code ? (
                  <Status code={bubble.code} />
                ) : (
                  <span className="inline-flex rounded border border-ink bg-white px-2 py-0.5 text-xs font-semibold text-ink">
                    pay {bubble.amount} {token}
                  </span>
                ))}
            </div>
          </div>
          <div data-part="body" className="relative z-10 w-full origin-bottom">
            <div className="flex h-14 w-full flex-col items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-ink bg-white text-ink sm:h-22 sm:gap-3">
              <div className="flex gap-3 sm:gap-5">
                <span data-part="eye" className="h-3 w-2 bg-ink sm:h-5 sm:w-3" />
                <span data-part="eye" className="h-3 w-2 bg-ink sm:h-5 sm:w-3" />
              </div>
              <span className="text-[0.6875rem] font-bold leading-none sm:text-sm">shopper</span>
            </div>
          </div>
          <div className="-mt-1 flex gap-4 sm:gap-8">
            <span data-part="foot" className="h-3 w-2.5 rounded-b-sm bg-white sm:h-4 sm:w-4" />
            <span data-part="foot" className="h-3 w-2.5 rounded-b-sm bg-white sm:h-4 sm:w-4" />
          </div>
        </div>

        <div className="absolute left-[calc(var(--post)+var(--gap)+var(--agent))] right-(--over) top-full pt-2">
          <div className="relative h-4 overflow-hidden rounded-sm border-[1.5px] border-paper">
            <div data-part="refused" className="absolute inset-0 origin-left scale-x-0 bg-red" />
            <div data-part="paid" className="absolute inset-0 origin-left scale-x-0 bg-yellow" />
            <div className="absolute inset-0 grid grid-cols-10 divide-x divide-paper/40">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-11 flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
        <p aria-live={touched ? "polite" : "off"} className="font-mono text-sm font-semibold tracking-[-0.03em]">
          {spent} / {limit} {token} spent today
          {bubble?.code && <span className="sr-only">. {bubble.amount} {token}: {bubble.code}</span>}
        </p>
        <div className="flex gap-3">
          <div className="flex rounded-md border-[1.5px] border-ink bg-paper text-ink shadow-[3px_3px_0_0_var(--btn-shadow)]">
            <button
              type="button"
              aria-label={`Pay ${pay} ${token}`}
              onClick={() => {
                setTouched(true);
                scene.current?.pay();
              }}
              className="min-h-11 rounded-l px-4 text-sm font-semibold transition-colors duration-150 hover:bg-yellow focus-visible:-outline-offset-4!"
            >
              Pay {pay}
            </button>
            <Select
              modal={false}
              value={token}
              onValueChange={(next) => {
                if (!next) return;
                setTouched(true);
                setToken(next);
                scene.current?.payWith(next);
              }}
            >
              <SelectTrigger
                aria-label="Token to pay with"
                className="min-h-11 w-28 rounded-none rounded-r border-0 border-l-[1.5px] bg-transparent font-semibold hover:bg-yellow focus-visible:-outline-offset-4! focus-visible:ring-0 dark:bg-transparent dark:hover:bg-yellow data-[size=default]:h-auto"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                align="end"
                alignItemWithTrigger={false}
                sideOffset={8}
                className="rounded-md border-[1.5px] border-ink bg-white p-1 shadow-none ring-0"
              >
                {(Object.keys(TOKENS) as Token[]).map((t) => (
                  <SelectItem key={t} value={t} className="min-h-11 rounded pl-3 font-medium">
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <button
            type="button"
            onClick={() => {
              setTouched(true);
              scene.current?.newDay();
            }}
            className="btn border-paper bg-ink text-paper shadow-none"
          >
            New day
          </button>
        </div>
      </div>
    </div>
  );
}
