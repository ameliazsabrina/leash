import { SectionHead, Window } from "./Window";

const ROWS = [
  ["Per period", "10"],
  ["Spent this window", "3"],
  ["Remaining", "7"],
  ["Per-transfer cap", "4"],
];

export function ReadIt({ realmPath }: { realmPath: string }) {
  return (
    <section aria-labelledby="read-it" className="on-dark">
      <div className="mx-auto flex w-full max-w-[76rem] flex-col items-center gap-12 px-5 py-16 sm:px-8 md:py-24">
        <div>
          <SectionHead
            dark
            id="read-it"
            title="Every budget is"
            mark="a page on chain."
            lead="The realm renders each agent's allowance as a gnoweb page. You, the agent's users or a judge can check what it may spend and what it has spent, with no login and no Leash server in between."
          />
        </div>

        <Window
          title={`gnoweb · ${realmPath}:agent/…`}
          aside="sample"
          className="w-full min-w-0 max-w-2xl"
        >
          <div className="p-5 md:p-6">
            <p className="text-2xl font-bold tracking-tight">
              Agent &lt;shopper address&gt;
            </p>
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
