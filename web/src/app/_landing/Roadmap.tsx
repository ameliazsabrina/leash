import { SectionHead } from "./Window";

const ITEMS = [
  {
    tag: "live on testnet",
    title: "Payments within limits",
    body: "Agents pay in GNOT and lshUSD, our test dollar, inside the allowance you set. Our server pauses an agent after 5 refused payments in 10 minutes.",
  },
  {
    tag: "next",
    title: "Dry runs",
    body: "check_transfer tells an agent whether a payment would pass, before it tries to pay.",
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
          title="What works, and"
          mark="what comes next."
          lead="Payments within limits are live on testnet. The rest builds on the same realm and the same MCP URL."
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
