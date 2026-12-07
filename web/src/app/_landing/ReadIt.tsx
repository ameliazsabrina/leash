import { SectionHead, Window } from "./Window";

const ROWS = [
  ["Per period", "10"],
  ["Spent this window", "3"],
  ["Remaining", "7"],
  ["Per-transfer cap", "4"],
];

export function ReadIt({ realmPath, live }: { realmPath: string; live: { href: string; label: string } }) {
  return (
    <section aria-labelledby="read-it" className="on-dark">
      <div className="mx-auto grid w-full max-w-[76rem] grid-cols-1 items-center gap-12 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHead
            dark
            id="read-it"
            eyebrow="read it yourself"
            title="Every budget is"
            mark="a page on chain."
            lead="The realm renders each agent's allowance as a gnoweb page. You, the agent's users or a judge can check what it may spend and what it has spent, with no login and no Leash server in between."
          />
          <a href={live.href} className="btn mt-8 bg-yellow text-ink">
            {live.label} <span aria-hidden="true">↗</span>
          </a>
        </div>

        <Window title={`gnoweb · ${realmPath}:agent/…`} aside="sample" className="min-w-0 lg:col-span-7">
          <div className="p-5 md:p-6">
            <p className="text-2xl font-bold tracking-tight">Agent &lt;shopper address&gt;</p>
            <p className="mt-6 font-bold">GNOT</p>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {ROWS.map(([k, v]) => (
                  <tr key={k} className="border-b border-ink/15">
                    <th scope="row" className="py-2 text-left font-normal">
                      {k}
                    </th>
                    <td className="py-2 text-right font-semibold">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="mt-4 flex flex-col gap-1 text-sm text-ink/70">
              <li>Period: 86400 seconds</li>
              <li>Recipients: &lt;merchant address&gt;</li>
              <li>Status: active</li>
            </ul>
          </div>
        </Window>
      </div>
    </section>
  );
}
