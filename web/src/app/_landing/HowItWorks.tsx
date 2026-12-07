import type { ReactNode } from "react";
import { SectionHead, Status } from "./Window";

const STEPS = [
  {
    title: "You set the allowance.",
    body: "Pick a token, an amount per period, an optional per-transfer cap, an expiry and up to 10 recipients. You sign it from Adena.",
  },
  {
    title: "The agent asks to pay.",
    body: "It calls transfer through its MCP URL. Our server simulates Spend first, so the agent learns about a refusal before anything is signed.",
  },
  {
    title: "The realm decides.",
    body: "Within the allowance, the realm sends the payment and emits Spent. Otherwise it panics with a named error, and nothing moves.",
  },
];

const CHECKS = ["allowance", "recipient", "per-transfer cap", "limit"];

export function HowItWorks() {
  return (
    <section id="how" className="on-dark scroll-mt-14">
      <div className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 md:py-24">
        <SectionHead dark eyebrow="how it works" title="Every payment runs" mark="inside the limit you set." />

        <div className="card mt-12">
          <div className="label flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-ink px-4 py-2.5">
            <span>how a payment moves</span>
            <span className="flex gap-4 font-normal text-ink/60">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm border border-ink bg-yellow" /> paid
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm border border-ink bg-red" /> refused by the realm
              </span>
            </span>
          </div>

          <div
            role="img"
            aria-label="An agent's transfer goes to the Leash server, which simulates Spend and signs. The vault realm checks allowance, recipient, per-transfer cap and limit, then either pays the merchant or refuses with an error code."
            className="flex flex-col items-stretch gap-0 p-5 md:p-8 lg:flex-row lg:items-center"
          >
            <Node title="shopper" sub="agent · MCP client" />
            <Wire step={2} label="transfer" />
            <Node title="leash server" sub="simulates Spend · signs" />
            <Wire />
            <div className="rounded-lg border-[1.5px] border-ink bg-yellow p-4 lg:w-60 lg:shrink-0">
              <div className="flex items-center justify-between gap-3">
                <p className="font-bold">vault realm</p>
                <Badge n={1} />
              </div>
              <p className="text-xs text-ink/70">allowance you signed in Adena</p>
              <ol className="mt-3 flex flex-col gap-1.5 text-xs">
                {CHECKS.map((c, i) => (
                  <li key={c} className="flex items-center gap-2 rounded border border-ink bg-white px-2 py-1">
                    <span className="text-ink/50">{i + 1}.</span> checking {c}
                  </li>
                ))}
              </ol>
            </div>
            <Wire step={3} />
            <div className="flex flex-col gap-3 lg:w-44 lg:shrink-0">
              <Outcome>
                <span className="font-bold">merchant.gno</span>
                <Status code="paid" />
              </Outcome>
              <Outcome>
                <span className="font-bold">nothing moves</span>
                <Status code="ErrOverLimit" />
              </Outcome>
            </div>
          </div>
        </div>

        <ol className="mt-12 grid gap-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <Badge n={i + 1} />
              <div>
                <h3 className="font-bold leading-snug">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-paper/75">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded border-[1.5px] border-current text-xs font-bold">
      {n}
    </span>
  );
}

function Node({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="rounded-lg border-[1.5px] border-ink bg-white px-4 py-3 shadow-[3px_3px_0_0_var(--color-ink)] lg:w-44 lg:shrink-0">
      <p className="font-bold">{title}</p>
      <p className="text-xs text-ink/60">{sub}</p>
    </div>
  );
}

function Outcome({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-[1.5px] border-ink bg-white px-3 py-2 text-sm">
      {children}
    </div>
  );
}

/** Connector between nodes: vertical on small screens, horizontal from lg up. */
function Wire({ step, label }: { step?: number; label?: string }) {
  return (
    <div className="relative flex min-h-10 items-center justify-center lg:min-h-0 lg:min-w-12 lg:flex-1">
      <span className="absolute inset-y-0 left-1/2 w-[1.5px] bg-ink lg:inset-x-0 lg:inset-y-auto lg:top-1/2 lg:h-[1.5px] lg:w-auto" />
      {(step || label) && (
        <span className="relative flex items-center gap-1 bg-white px-1 text-[0.6875rem] text-ink">
          {step && <Badge n={step} />}
          {label}
        </span>
      )}
    </div>
  );
}
