import { LeashLogo } from "./LeashLogo";

export function Footer({
  links,
  chainId,
}: {
  links: { label: string; href: string }[];
  chainId: string;
}) {
  return (
    <footer className="on-dark overflow-hidden">
      <div className="mx-auto w-full max-w-[76rem] px-5 pt-12 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <a href="#top" className="flex min-h-11 items-center">
            <LeashLogo className="h-5 w-auto" />
          </a>
          <ul className="flex flex-wrap items-center gap-x-6">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="flex min-h-11 items-center text-sm hover:text-yellow">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-paper/20 pt-6 text-xs text-paper/60">
          <p>Built on Gno.land · testnet {chainId}</p>
          <a href="#top" className="flex min-h-11 items-center hover:text-paper">
            back to top ↑
          </a>
        </div>
      </div>
      <p
        aria-hidden="true"
        className="mx-auto w-full max-w-[76rem] select-none px-5 font-pixel text-[clamp(6rem,26vw,22rem)] leading-[0.8] text-yellow sm:px-8"
      >
        leash
      </p>
    </footer>
  );
}
