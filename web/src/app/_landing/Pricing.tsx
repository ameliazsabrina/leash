import { SectionHead } from "./Window";

// From docs/spec.md, Business model (D-019). Change both together.
const PLANS = [
  { name: "Free", price: "$0", agents: "2 agents", included: "200 confirmed transfers a month", over: "Transfers stop until next month" },
  { name: "Pro", price: "$19 / month", agents: "25 agents", included: "10,000 confirmed transfers a month", over: "$0.003 per transfer above that" },
  { name: "Scale", price: "$99 / month", agents: "Unlimited agents", included: "100,000 confirmed transfers a month", over: "$0.002 per transfer above that" },
];

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-14">
      <div className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 md:py-24">
        <SectionHead
          eyebrow="pricing"
          title="We charge for the hosted service."
          mark="The realm stays free."
          lead="Only confirmed transfers count. A refusal is the product working, so refusals, dry runs and reads are free."
        />
        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {PLANS.map((p) => (
            <li key={p.name} className="card flex flex-col gap-4 p-5">
              <p className="text-sm font-semibold">{p.name}</p>
              <p className="text-3xl font-bold tracking-tight">{p.price}</p>
              <ul className="flex flex-col gap-2 border-t border-ink/15 pt-4 text-sm leading-relaxed">
                <li>{p.agents}</li>
                <li>{p.included}</li>
                <li className="text-ink/70">{p.over}</li>
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-ink/70">
          Prices are in USD and settled in GNOT. Each agent pays its own network gas in GNOT, and we
          add no markup. Billing starts after mainnet transfers unlock.
        </p>
      </div>
    </section>
  );
}
