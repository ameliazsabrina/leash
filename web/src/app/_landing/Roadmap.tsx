import { SectionHead } from "./Window";

// Switch the first tag to "live on testnet" once M3 is deployed on Onyx.
const ITEMS = [
  {
    tag: "deploying",
    title: "Payments within limits",
    body: "Agents pay in GNOT and lshUSD, our test dollar, inside the allowance you set.",
  },
  {
    tag: "next",
    title: "Dry runs and auto-pause",
    body: "check_transfer tells an agent whether a payment would pass. Our server pauses an agent after a run of refusals.",
  },
  {
    tag: "planned",
    title: "Approvals and a rolling window",
    body: "You approve a payment over the limit from a review link. The period becomes a rolling window instead of a fixed one.",
  },
];

export function Roadmap() {
  return (
    <section aria-labelledby="roadmap" className="on-dark">
      <div className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 md:py-24">
        <SectionHead
          dark
          id="roadmap"
          eyebrow="roadmap"
          title="What works, and"
          mark="what comes next."
          lead="Payments within limits ship first. The rest builds on the same realm and the same MCP URL."
        />
        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {ITEMS.map((it, i) => (
            <li key={it.tag} className={`card flex flex-col gap-3 p-5 ${i === 0 ? "bg-yellow" : ""}`}>
              <span className="w-fit rounded border-[1.5px] border-ink bg-white px-2 py-0.5 text-xs font-semibold">
                {it.tag}
              </span>
              <h3 className="text-lg font-bold leading-snug">{it.title}</h3>
              <p className="text-sm leading-relaxed">{it.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
