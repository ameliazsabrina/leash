import { SectionHead } from "./Window";

const ROWS = [
  {
    q: "Where the limit lives",
    today: "In the app or service that holds the agent's key",
    leash: "In the vault realm on Gno.land",
  },
  {
    q: "If the server is broken into",
    today: "The attacker gets whatever the key can reach",
    leash: "The most they can spend is each agent's remaining allowance, plus the GNOT it holds for gas",
  },
  {
    q: "Revoking an agent",
    today: "Through the service that holds the key",
    leash: "From Adena, without our server",
  },
  {
    q: "Getting your funds back",
    today: "Move them out of the agent's wallet",
    leash: "Withdraw from the vault with Adena, without us",
  },
  {
    q: "Who can check the limit",
    today: "Whoever runs the service",
    leash: "Anyone, on a public gnoweb page",
  },
];

export function Why() {
  return (
    <section id="why" aria-labelledby="why-title" className="scroll-mt-14">
      <div className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 md:py-24">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
          <SectionHead id="why-title" eyebrow="why" title="A limit our server" mark="can't lift." />
          <p className="max-w-md text-sm leading-relaxed text-ink/75 md:text-base">
            Leash puts the limit in the realm, not on our server. Our server signs for your agents, and
            the realm still checks every payment it sends.
          </p>
        </div>

        <div className="card mt-12 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b-[1.5px] border-ink">
                <th scope="col" className="w-1/4 px-4 py-3 font-normal text-ink/60">
                  <span className="sr-only">Question</span>
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="rounded border border-ink bg-red px-2 py-0.5 text-xs">a funded agent key</span>
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="rounded border border-ink bg-yellow px-2 py-0.5 text-xs">with leash</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.q} className="border-b border-ink/15 last:border-0">
                  <th scope="row" className="px-4 py-4 align-top font-semibold">
                    {r.q}
                  </th>
                  <td className="px-4 py-4 align-top text-ink/70">{r.today}</td>
                  <td className="px-4 py-4 align-top">{r.leash}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
