"use client";

import { useEffect, useReducer, useState, useSyncExternalStore, type ReactNode } from "react";
import { SectionHead, Status, Window } from "./Window";
import { DEFAULTS, MERCHANT, QUEUE, check, type Outcome, type Settings } from "./spendCheck";

type Row =
  | { id: number; kind: "pay"; amount: number; to: string; outcome: Outcome }
  | { id: number; kind: "day"; day: number };

type State = { settings: Settings; spent: number; next: number; day: number; seq: number; rows: Row[] };

type Action =
  | { type: "tick" }
  | { type: "settings"; patch: Partial<Settings> }
  | { type: "resetDay" };

const MAX_ROWS = 8;
const INITIAL: State = { settings: DEFAULTS, spent: 0, next: 0, day: 1, seq: 0, rows: [] };

function push(rows: Row[], row: Row) {
  return [row, ...rows].slice(0, MAX_ROWS);
}

function newDay(s: State): State {
  const day = s.day + 1;
  return { ...s, spent: 0, day, seq: s.seq + 1, rows: push(s.rows, { id: s.seq, kind: "day", day }) };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "tick": {
      // Once the queue has run, the next tick starts a new day and replays it.
      const base = s.next >= QUEUE.length ? { ...newDay(s), next: 0 } : s;
      const p = QUEUE[base.next];
      const outcome = check(base.settings, base.spent, p);
      return {
        ...base,
        next: base.next + 1,
        spent: outcome.ok ? outcome.spent : base.spent,
        seq: base.seq + 1,
        rows: push(base.rows, { id: base.seq, kind: "pay", amount: p.amount, to: p.to, outcome }),
      };
    }
    case "settings": {
      const settings = { ...s.settings, ...a.patch };
      settings.perTxCap = Math.min(settings.perTxCap, settings.perPeriod);
      return { ...s, settings };
    }
    case "resetDay":
      return { ...newDay(s), next: 0 };
  }
}

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeMotion(cb: () => void) {
  const m = window.matchMedia(REDUCED);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

export function ControlDemo({ realm }: { realm: string }) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(REDUCED).matches,
    () => true,
  );
  // null follows the motion preference; a click on Play or Pause overrides it.
  const [mode, setMode] = useState<"auto" | "manual" | null>(null);
  const auto = mode ? mode === "auto" : !reduced;

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => dispatch({ type: "tick" }), 2000);
    return () => window.clearInterval(id);
  }, [auto]);

  const { settings: s, spent } = state;
  const set = (patch: Partial<Settings>) => dispatch({ type: "settings", patch });
  const pct = s.revoked ? 0 : Math.min(100, Math.round((spent / s.perPeriod) * 100));

  return (
    <section id="control" className="scroll-mt-14">
      <div className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 md:py-24">
        <SectionHead
          eyebrow="control"
          title="You decide what"
          mark="each agent can spend."
          lead="Try it. The agent below, shopper, tries a payment every two seconds. Change its allowance and watch which payments the realm lets through."
        />

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Window title="shopper may" aside="agent" className="min-w-0 lg:col-span-5">
            <div className="flex flex-col divide-y divide-ink/15">
              <Control label="Limit per day">
                <Stepper
                  label="limit per day"
                  value={s.perPeriod}
                  min={1}
                  max={50}
                  disabled={s.revoked}
                  onChange={(v) => set({ perPeriod: v })}
                />
              </Control>
              <Control label="Per-transfer cap">
                <div className="flex items-center gap-3">
                  <Switch
                    label="Per-transfer cap"
                    checked={s.capOn}
                    disabled={s.revoked}
                    onChange={(v) => set({ capOn: v })}
                  />
                  <Stepper
                    label="per-transfer cap"
                    value={s.perTxCap}
                    min={1}
                    max={s.perPeriod}
                    disabled={s.revoked || !s.capOn}
                    onChange={(v) => set({ perTxCap: v })}
                  />
                </div>
              </Control>
              <Control label={`Only pay ${MERCHANT}`}>
                <Switch
                  label={`Only pay ${MERCHANT}`}
                  checked={s.allowlistOn}
                  disabled={s.revoked}
                  onChange={(v) => set({ allowlistOn: v })}
                />
              </Control>
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => set({ revoked: !s.revoked })}
                  className={`btn w-full ${s.revoked ? "bg-white" : "bg-red"}`}
                >
                  {s.revoked ? "Set the allowance again" : "Revoke shopper"}
                </button>
              </div>
            </div>
          </Window>

          <Window title="activity log" aside="payments and your changes" className="min-w-0 lg:col-span-7">
            <div className="flex flex-col gap-4 p-4">
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-sm font-semibold">
                    {s.revoked ? "no allowance" : `${spent} / ${s.perPeriod} GNOT today`}
                  </p>
                  <p className="text-xs text-ink/60">day {state.day}</p>
                </div>
                <div
                  className="mt-2 h-3 overflow-hidden rounded-sm border-[1.5px] border-ink bg-white"
                  role="meter"
                  aria-label="Spent today"
                  aria-valuemin={0}
                  aria-valuemax={s.perPeriod}
                  aria-valuenow={s.revoked ? 0 : spent}
                >
                  <div
                    className="h-full bg-ink transition-[width] duration-200 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMode(auto ? "manual" : "auto")}
                  className="btn bg-white"
                >
                  {auto ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "tick" })}
                  className="btn bg-yellow"
                >
                  Next payment
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "resetDay" })}
                  className="min-h-11 px-2 text-sm underline underline-offset-4 hover:text-ink/60"
                >
                  Reset day
                </button>
              </div>

              <ol
                role="log"
                aria-live={auto ? "off" : "polite"}
                aria-label="Payments"
                className="flex min-h-80 flex-col gap-2"
              >
                {state.rows.length === 0 && (
                  <li className="py-3 text-sm text-ink/60">Waiting for the first payment.</li>
                )}
                {state.rows.map((r) =>
                  r.kind === "day" ? (
                    <li key={r.id} className="row-in py-2 text-xs text-ink/60">
                      Day {r.day} starts. Spent resets to 0.
                    </li>
                  ) : (
                    <li
                      key={r.id}
                      className={`row-in grid grid-cols-[1fr_auto] items-center gap-3 rounded-md border-[1.5px] px-3 py-2 text-sm sm:grid-cols-[4.5rem_1fr_auto] ${
                        r.outcome.ok ? "border-ink/15" : "border-ink bg-red/35"
                      }`}
                    >
                      <span className="font-semibold">{r.amount} GNOT</span>
                      <span className="hidden truncate text-ink/70 sm:block">→ {r.to}</span>
                      <Status code={r.outcome.ok ? "paid" : r.outcome.code} />
                    </li>
                  ),
                )}
              </ol>
            </div>
          </Window>
        </div>

        <div className="mt-6 max-w-3xl text-sm leading-relaxed">
          <p>
            Simulated in your browser. The same checks run in{" "}
            <code className="font-semibold">{realm}</code>, in this order: allowance, recipient,
            per-transfer cap, limit.
          </p>
          <details className="mt-2">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">
              About the daily window
            </summary>
            <p className="max-w-2xl">
              The realm counts spending in fixed windows, one per period. An agent that spends its
              full limit just before a window ends can spend it again just after, so it can move up
              to twice the limit across that boundary. A rolling window is on the roadmap.
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}

function Control({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </div>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  const btn =
    "flex size-11 items-center justify-center text-lg transition-colors duration-150 hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-40";
  return (
    <div role="group" aria-label={label} className="flex items-center overflow-hidden rounded-md border-[1.5px] border-ink bg-white">
      <button
        type="button"
        className={btn}
        aria-label={`Lower ${label}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output aria-live="polite" className="min-w-20 text-center text-sm font-semibold">
        {value} GNOT
      </output>
      <button
        type="button"
        className={btn}
        aria-label={`Raise ${label}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}

function Switch({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group flex min-h-11 items-center disabled:opacity-40"
    >
      <span className="flex h-6 w-11 items-center rounded-full border-[1.5px] border-ink bg-white p-0.5 transition-colors duration-150 group-aria-checked:bg-ink">
        <span className="size-4 rounded-full border-[1.5px] border-ink bg-white transition-[translate] duration-150 ease-out group-aria-checked:translate-x-5 group-aria-checked:bg-yellow" />
      </span>
    </button>
  );
}
