import { FooterLeash } from "./FooterLeash";

export function Footer({
  links,
  chainId,
}: {
  links: { label: string; href: string }[];
  chainId: string;
}) {
  return (
    <footer className="on-dark overflow-hidden">
      <div className="mx-auto w-full max-w-[76rem] px-5 pt-16 pb-6 sm:px-8 md:pt-24">
        <a href="#top" aria-label="Leash, back to top" className="block text-yellow">
          <FooterLeash className="h-auto w-full overflow-visible" />
        </a>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-paper/20 pt-4 text-sm md:mt-16">
          <p className="text-paper/70">Built on Gno.land · testnet {chainId}</p>
          <ul className="flex flex-wrap items-center gap-x-6">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="flex min-h-11 items-center hover:text-yellow">
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <a href="#top" className="flex min-h-11 items-center hover:text-yellow">
                Back to top
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
