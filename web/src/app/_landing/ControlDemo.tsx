"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useId, useRef, useState, type ReactNode } from "react";
import { SectionHead, Status } from "./Window";
import {
  DEMOS,
  MERCHANT,
  runDay,
  type DemoToken,
  type Settings,
  type Verdict,
} from "./spendCheck";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const TOKENS = Object.keys(DEMOS) as DemoToken[];

export function ControlDemo() {
  const [token, setToken] = useState<DemoToken>("GNOT");
  const [allowances, setAllowances] = useState<Record<DemoToken, Settings>>({
    GNOT: DEMOS.GNOT.defaults,
    lshUSD: DEMOS.lshUSD.defaults,
  });
  const set = (patch: Partial<Settings>) =>
    setAllowances((all) => ({ ...all, [token]: { ...all[token], ...patch } }));

  const { step, max } = DEMOS[token];
  const settings = allowances[token];

  // A cap above the limit does nothing. The chosen cap comes back when the limit is raised again.
  const s = {
    ...settings,
    perTxCap: Math.min(settings.perTxCap, settings.perPeriod),
  };

  return (
    <section
      id="control"
      aria-labelledby="control-title"
      className="scroll-mt-14"
    >
      <div className="mx-auto w-full max-w-[76rem] px-5 py-14 sm:px-8 lg:py-10">
        <div className="grid items-center gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,1fr)_32rem]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-4">
              <p className="font-heading text-lg font-bold tracking-[-0.03em] md:text-xl">
                Rules for shopper
              </p>
              <Choice
                label="Token"
                value={token}
                options={TOKENS.map((t) => ({ label: t, value: t }))}
                onChange={setToken}
              />
            </div>
            <fieldset
              disabled={s.revoked}
              aria-label={`${token} rules`}
              className="min-w-0 transition-opacity duration-150 disabled:opacity-40"
            >
              <Rule label="Spend per day">
                <Stepper
                  label="daily limit"
                  token={token}
                  value={s.perPeriod}
                  step={step}
                  max={max}
                  onChange={(v) => set({ perPeriod: v })}
                />
              </Rule>
              <Rule label="Most per payment">
                <Stepper
                  label="per-payment cap"
                  token={token}
                  value={s.perTxCap}
                  step={step}
                  max={s.perPeriod}
                  onChange={(v) => set({ perTxCap: v })}
                />
              </Rule>
              <Rule label="Who it can pay">
                <Choice
                  label="Who shopper can pay"
                  value={s.allowlistOn ? "merchant" : "anyone"}
                  options={[
                    { label: `Only ${MERCHANT}`, value: "merchant" },
                    { label: "Anyone", value: "anyone" },
                  ]}
                  onChange={(v) => set({ allowlistOn: v === "merchant" })}
                />
              </Rule>
            </fieldset>
            <button
              type="button"
              onClick={() => set({ revoked: !s.revoked })}
              className={`btn mt-4 max-sm:w-full ${s.revoked ? "bg-yellow" : "bg-red"}`}
            >
              {s.revoked ? `Allow ${token} again` : `Revoke ${token}`}
            </button>
          </div>

          <ShoppingList settings={s} token={token} />
        </div>

        <div className="mt-12">
          <SectionHead
            compact
            id="control-title"
            title="You decide what"
            mark="each agent can spend."
            lead="shopper wants to make six payments today. Change its rules and see which go through."
          />
        </div>
      </div>
    </section>
  );
}

/** On first scroll shopper climbs up behind the card and the verdicts are stamped, once. */
function ShoppingList({
  settings: s,
  token,
}: {
  settings: Settings;
  token: DemoToken;
}) {
  const root = useRef<HTMLDivElement>(null);
  const { verdicts, spent } = runDay(s, DEMOS[token].day);
  const passed = verdicts.filter((v) => v.outcome.ok).length;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: root.current,
              start: "top 65%",
              once: true,
            },
          })
          .from("[data-agent]", {
            yPercent: 100,
            duration: 0.5,
            ease: "back.out(1.4)",
          })
          .from(
            "[data-stamp]",
            {
              autoAlpha: 0,
              scale: 1.3,
              duration: 0.2,
              ease: "power2.out",
              stagger: 0.1,
            },
            "-=0.1",
          );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="mx-auto w-full max-w-lg min-w-0 max-lg:order-first">
      <div className="flex items-end justify-between gap-4 px-4">
        <Shopper hiding={s.revoked} />
        <p role="status" className="pb-3 text-right text-sm font-semibold">
          {s.revoked
            ? `No ${token} allowance, so nothing goes through.`
            : `${passed} of ${verdicts.length} payments go through.`}
        </p>
      </div>

      <div className="card relative overflow-hidden">
        <div className="border-b-[1.5px] border-ink px-4 py-3">
          <p className="text-sm font-semibold">
            {s.revoked
              ? `No ${token} allowance`
              : `${spent} of ${s.perPeriod} ${token} spent today`}
          </p>
          <div
            role="meter"
            aria-label={`Spent today, in ${token}`}
            aria-valuemin={0}
            aria-valuemax={s.perPeriod}
            aria-valuenow={spent}
            className="mt-1.5 h-3.5 overflow-hidden rounded-sm border-[1.5px] border-ink"
          >
            <div
              className="size-full origin-left bg-yellow transition-[scale] duration-200 ease-out motion-reduce:transition-none"
              style={{ scale: `${spent / s.perPeriod} 1` }}
            />
          </div>
        </div>
        <ul
          aria-label="Payments shopper wants to make today"
          className="divide-y divide-ink/15"
        >
          {verdicts.map((v, i) => (
            <li
              key={i}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2"
            >
              <div>
                <p className="text-sm font-semibold">
                  {v.item}, {v.amount} {token}
                </p>
                <p className="text-xs text-ink/70">{explain(v, s, token)}</p>
              </div>
              <span data-stamp>
                {/* A new key restarts the stamp animation, so only verdicts that changed move. */}
                <span
                  key={v.outcome.ok ? "paid" : v.outcome.code}
                  className="stamp-in block"
                >
                  <Status code={v.outcome.ok ? "paid" : v.outcome.code} />
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function explain(
  { outcome, to, left }: Verdict,
  s: Settings,
  token: DemoToken,
) {
  if (outcome.ok) return `to ${to}`;
  switch (outcome.code) {
    case "ErrNoAllowance":
      return `no ${token} allowance`;
    case "ErrRecipient":
      return `${to} isn't on your list`;
    case "ErrOverTxCap":
      return `over ${s.perTxCap} ${token} per payment`;
    case "ErrOverLimit":
      return left > 0
        ? `only ${left} ${token} left today`
        : "nothing left today";
  }
}

/** Ducks behind the card when revoked, with only its eyes showing. */
function Shopper({ hiding }: { hiding: boolean }) {
  return (
    <div data-agent aria-hidden="true" className="shrink-0">
      <div
        className={`flex h-14 w-24 flex-col items-center justify-center gap-1.5 rounded-t-[10px] border-[1.5px] border-b-0 border-ink bg-white font-mono tracking-[-0.03em] transition-[translate] duration-200 ease-out motion-reduce:transition-none ${
          hiding ? "translate-y-6" : ""
        }`}
      >
        <div className="flex gap-4">
          <span className="h-4 w-2.5 bg-ink" />
          <span className="h-4 w-2.5 bg-ink" />
        </div>
        <span className="text-sm font-bold leading-none">shopper</span>
      </div>
    </div>
  );
}

function Rule({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-ink/25 py-4">
      <span className="text-sm font-semibold md:text-base">{label}</span>
      {children}
    </div>
  );
}

function Stepper({
  label,
  token,
  value,
  step,
  max,
  onChange,
}: {
  label: string;
  token: DemoToken;
  value: number;
  step: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const btn =
    "flex size-11 items-center justify-center text-lg transition-colors duration-150 hover:bg-yellow focus-visible:-outline-offset-4! disabled:pointer-events-none disabled:text-ink/30";
  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center overflow-hidden rounded-md border-[1.5px] border-ink bg-white"
    >
      <button
        type="button"
        className={btn}
        aria-label={`Lower ${label}`}
        disabled={value <= step}
        onClick={() => onChange(value - step)}
      >
        −
      </button>
      <output className="min-w-24 text-center text-sm font-semibold tabular-nums">
        {value} {token}
      </output>
      <button
        type="button"
        className={btn}
        aria-label={`Raise ${label}`}
        disabled={value >= max}
        onClick={() => onChange(value + step)}
      >
        +
      </button>
    </div>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { label: string; value: T }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex overflow-hidden rounded-md border-[1.5px] border-ink bg-white text-sm font-semibold"
    >
      {options.map((o) => (
        <label
          key={o.value}
          className="relative flex min-h-11 cursor-pointer items-center px-3 transition-colors duration-150 hover:bg-yellow has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-dashed"
        >
          <input
            type="radio"
            name={name}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="sr-only"
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}
