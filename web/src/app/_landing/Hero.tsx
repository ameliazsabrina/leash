import { Status } from "./Window";

const CARDS = [
  {
    to: "merchant.gno",
    amount: 3,
    code: "paid",
    tilt: "-rotate-6 translate-y-3",
  },
  { to: "merchant.gno", amount: 5, code: "ErrOverTxCap", tilt: "z-10" },
  {
    to: "g1…unknown",
    amount: 1,
    code: "ErrRecipient",
    tilt: "rotate-6 translate-y-3",
  },
];

export function Hero({ realmPath }: { realmPath: string }) {
  return (
    <section id="top" className="on-dark">
      <div className="mx-auto grid w-full max-w-[76rem] grid-cols-1 items-center gap-14 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h1 className="text-balance text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.04em]">
            Give your agent a budget{" "}
            <span className="box-decoration-clone bg-yellow px-[0.18em] text-ink">
              it can&apos;t exceed.
            </span>
          </h1>
          <p className="mt-8 max-w-lg text-sm font-medium leading-relaxed md:text-base">
            Your funds stay in a vault realm on Gno.land. Each agent gets its
            own allowance per period, and the realm refuses any payment over it.
          </p>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-paper/70 md:text-base">
            Agents connect with one MCP URL and never hold your keys.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a
              href="#connect"
              className="btn h-14 bg-yellow px-7 text-base text-ink max-sm:w-full"
            >
              Get started <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <div
          role="img"
          aria-label="Three payments from an agent called shopper reach the vault realm: 3 GNOT is paid, 5 GNOT is refused with ErrOverTxCap, and 1 GNOT to an unknown address is refused with ErrRecipient."
          className="mx-auto w-full max-w-md lg:col-span-6 lg:max-w-lg"
        >
          <div className="flex justify-center px-4">
            {CARDS.map((c) => (
              <div
                key={c.code}
                className={`card -mx-2 flex w-36 flex-col gap-2 p-3 pb-8 sm:w-44 ${c.tilt}`}
              >
                <Status code={c.code} />
                <span className="mt-1 text-lg font-bold leading-none">
                  pay {c.amount} GNOT
                </span>
                <span className="truncate text-[0.6875rem] text-ink/60">
                  → {c.to}
                </span>
              </div>
            ))}
          </div>
          <div className="card relative z-20 -mt-5 bg-yellow p-4 sm:p-5">
            <p className="text-xs font-semibold">every payment goes through</p>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-2xl font-bold tracking-tight">
                your vault realm
              </p>
              <span className="rounded border border-ink bg-white px-2 py-0.5 text-[0.6875rem] font-bold">
                {realmPath}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 border-t-[1.5px] border-ink pt-3 text-xs font-semibold">
              <span>shopper · 3 / 10 GNOT today</span>
              <span>allowance set by you</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
