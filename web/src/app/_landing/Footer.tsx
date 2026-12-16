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
      <div className="mx-auto flex w-full max-w-[76rem] flex-col items-center px-5 pt-16 pb-10 text-center sm:px-8">
        <a href="#top" aria-label="Leash, back to top" className="w-full max-w-3xl text-yellow">
          <LeashLogo className="h-auto w-full" />
        </a>
        <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-6">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} className="flex min-h-11 items-center text-sm hover:text-yellow">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex w-full flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-paper/20 pt-6 text-xs text-paper/60">
          <p>Built on Gno.land · testnet {chainId}</p>
          <a href="#top" className="flex min-h-11 items-center hover:text-paper">
            back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
