"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RotateCcw } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { createDropTimeline } from "./dropTimeline";
import { Status } from "./Window";

gsap.registerPlugin(useGSAP, ScrollTrigger);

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

/** The order spend.gno checks them in. The limit is the fourth gate, rendered separately. */
const GATES = [
  { name: "allowance", value: "expires in 30 days" },
  { name: "recipient", value: "merchant.gno" },
  { name: "per-transfer cap", value: "5 GNOT" },
];

/**
 * Payments fall down a shaft, and each realm check is a trapdoor.
 * The markup is the finished scene, so it reads without scripts or motion.
 */
export function PaymentDrop() {
  const root = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = createDropTimeline(root.current!);
        timeline.current = tl;
        ScrollTrigger.create({
          trigger: "[data-scene]",
          start: "top 40%",
          once: true,
          onEnter: () => tl.play(),
        });
        return () => {
          timeline.current = null;
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      className="mt-12 grid items-center gap-y-14 md:mt-16 lg:grid-cols-[minmax(0,1fr)_30rem] lg:gap-x-24"
    >
      <ol className="flex flex-col gap-9 lg:gap-12">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="relative flex size-7 shrink-0 items-center justify-center rounded border-[1.5px] border-yellow text-sm font-bold text-yellow">
              {i + 1}
              <span
                data-step
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center bg-yellow text-ink"
              >
                {i + 1}
              </span>
            </span>
            <div>
              <h3 className="text-lg font-bold leading-snug md:text-xl">{s.title}</h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-paper/80 md:text-base">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="relative mx-auto w-full max-w-120">
        <div
          data-scene
          role="img"
          aria-label="Two payments from an agent called shopper. The server dry-runs each one against four realm checks: allowance, recipient, per-transfer cap and limit. 3 GNOT passes, is signed and reaches merchant.gno. 4 GNOT would pass the limit of 10 GNOT a day, so the realm refuses with ErrOverLimit and nothing is signed."
          className="relative isolate font-mono tracking-[-0.03em] [--shaft-x:0.75rem] [--shaft:8.5rem] sm:[--shaft-x:1.5rem]"
        >
          <div className="relative z-30 ml-(--shaft-x) flex w-(--shaft) flex-col items-center">
            <div
              data-agent
              className="flex h-20 w-28 origin-bottom flex-col items-center justify-center gap-2.5 rounded-[10px] border-[1.5px] border-ink bg-white text-ink"
            >
              <div className="flex gap-5">
                <span data-eye className="h-5 w-3 bg-ink" />
                <span data-eye className="h-5 w-3 bg-ink" />
              </div>
              <span className="text-sm font-bold leading-none">shopper</span>
            </div>
            <div className="flex gap-8">
              <span className="h-3 w-4 rounded-b-sm bg-white" />
              <span className="h-3 w-4 rounded-b-sm bg-white" />
            </div>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-(--shaft-x) z-[1] w-(--shaft) border-x-[1.5px] border-paper bg-ink"
            />

            <Row className="rounded-[10px] border-[1.5px] border-paper" floor={<Flaps />}>
              <p className="text-sm font-bold">leash server</p>
              <p className="text-xs text-paper/75">dry run, then signs</p>
            </Row>

            <div className="card my-5 bg-yellow">
              <p className="border-b-[1.5px] border-ink py-2.5 pl-[calc(var(--shaft-x)+var(--shaft)+0.875rem)] text-sm font-bold">
                your vault realm
              </p>
              {GATES.map((g) => (
                <Row key={g.name} floor={<Flaps gate />}>
                  <Rule name={g.name}>{g.value}</Rule>
                </Row>
              ))}
              <Row
                floor={
                  <>
                    <Slip part="dry-paid" amount={3} className="invisible" />
                    <Slip part="dry-refused" amount={4} />
                    <Flaps gate refuses />
                  </>
                }
              >
                <Rule name="limit">
                  <span data-spent>7</span> of 10 GNOT today
                </Rule>
                <span data-refusal className="mt-1 block w-fit origin-left">
                  <Status code="ErrOverLimit" />
                </span>
              </Row>
            </div>

            <Row
              className="rounded-[10px] border-[1.5px] border-paper"
              floor={<Slip part="signed" amount={3} signed />}
            >
              <p className="text-sm font-bold">merchant.gno</p>
              <span data-receipt className="mt-1 block w-fit origin-left">
                <Status code="paid" />
              </span>
            </Row>
          </div>
        </div>
        <button
          type="button"
          onClick={() => timeline.current?.restart()}
          className="btn absolute right-0 top-5 border-paper bg-ink px-4 text-paper shadow-none motion-reduce:hidden"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Replay
        </button>
      </div>
    </div>
  );
}

/** One level of the shaft. `floor` sits inside the shaft, the label beside it. */
function Row({
  floor,
  className = "",
  children,
}: {
  floor: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative flex h-21 flex-col justify-center pl-[calc(var(--shaft-x)+var(--shaft)+0.875rem)] pr-2 ${className}`}
    >
      <div className="absolute inset-y-0 left-(--shaft-x) w-(--shaft)">{floor}</div>
      {children}
    </div>
  );
}

function Rule({ name, children }: { name: string; children: ReactNode }) {
  return (
    <>
      <p className="text-xs text-ink/70">{name}</p>
      <p data-rule className="text-sm font-bold">
        {children}
      </p>
    </>
  );
}

function Flaps({ gate = false, refuses = false }: { gate?: boolean; refuses?: boolean }) {
  return (
    <div data-floor data-gate={gate || undefined} className="absolute inset-x-0 bottom-0 z-20 flex h-1.5">
      {["origin-top-left", "origin-top-right"].map((hinge) => (
        <span key={hinge} data-flap className={`relative h-full flex-1 bg-paper ${hinge}`}>
          {refuses && <span data-shut className="absolute inset-0 bg-red" />}
        </span>
      ))}
    </div>
  );
}

/** Dashed until the server signs it. */
function Slip({
  part,
  amount,
  signed = false,
  className = "",
}: {
  part: string;
  amount: number;
  signed?: boolean;
  className?: string;
}) {
  return (
    <div
      data-slip={part}
      className={`absolute bottom-1.5 left-1/2 z-10 -ml-13 flex h-12 w-26 flex-col items-center justify-center rounded border-[1.5px] leading-tight ${
        signed ? "border-ink bg-white text-ink" : "border-dashed border-paper bg-ink text-paper"
      } ${className}`}
    >
      <span className="text-sm font-bold">{amount} GNOT</span>
      <span className="text-[0.6875rem]">{signed ? "signed" : "dry run"}</span>
    </div>
  );
}
