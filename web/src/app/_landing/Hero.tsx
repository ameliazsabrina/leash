import { Status } from "./Window";

// shopper's sample allowances: 10 GNOT and 20 lshUSD a day. The third card goes over the lshUSD limit.
// Each card stacks above the one before, so it lands on top as it drops in.
const CARDS = [
  { to: "merchant.gno", amount: 3, token: "GNOT", code: "paid", tilt: "-rotate-6 translate-y-3" },
  { to: "merchant.gno", amount: 12, token: "lshUSD", code: "paid", tilt: "z-10" },
  { to: "merchant.gno", amount: 15, token: "lshUSD", code: "ErrOverLimit", tilt: "z-[15] rotate-6 translate-y-3" },
];

export function Hero({ realmPath }: { realmPath: string }) {
  return (
    <section id="top" className="on-dark">
      <div className="mx-auto flex w-full max-w-[76rem] flex-col items-center gap-16 px-5 py-16 text-center sm:px-8 md:py-24">
        <div className="flex max-w-3xl flex-col items-center">
          <h1 className="text-balance text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.04em]">
            Give your agent a budget{" "}
            <span className="box-decoration-clone bg-yellow px-[0.18em] text-ink">
              it can&apos;t exceed.
            </span>
          </h1>
          <p className="mt-8 max-w-xl text-sm font-medium leading-relaxed md:text-base">
            Your funds stay in a vault realm on Gno.land. Each agent gets its
            own allowance per period, and the realm refuses any payment over it.
          </p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-paper/70 md:text-base">
            Agents connect with one MCP URL and never hold your keys.
          </p>
          <div className="mt-10 flex w-full flex-wrap items-center justify-center gap-x-6 gap-y-4">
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
          aria-label="Three payments from an agent called shopper reach the vault realm: 3 GNOT is paid, 12 lshUSD is paid, and 15 lshUSD is refused with ErrOverLimit because it would pass the 20 lshUSD daily limit."
          className="w-full max-w-md text-left lg:max-w-lg"
        >
          <div className="flex justify-center px-4">
            {CARDS.map((c, i) => (
              <div
                key={`${c.amount}-${c.token}`}
                style={{ animationDelay: `${i * 450}ms` }}
                className={`hero-drop card -mx-4 flex w-32 shrink-0 flex-col gap-2 p-3 pb-8 sm:-mx-2 sm:w-44 ${c.tilt}`}
              >
                <span className="hero-stamp" style={{ animationDelay: `${i * 450 + 380}ms` }}>
                  <Status code={c.code} />
                </span>
                <span className="mt-1 text-base font-bold leading-none sm:text-lg">
                  {c.amount} {c.token}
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
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t-[1.5px] border-ink pt-3 text-xs font-semibold">
              <span>shopper · 3 / 10 GNOT · 12 / 20 lshUSD today</span>
              <span>allowance set by you</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
