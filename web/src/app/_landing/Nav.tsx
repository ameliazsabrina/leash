import { LeashLogo } from "./LeashLogo";

const ITEMS = [
  { href: "#why", label: "Why" },
  { href: "#how", label: "How it works" },
  { href: "#control", label: "Control" },
  { href: "#connect", label: "Connect" },
  { href: "#pricing", label: "Pricing" },
];

export function Nav({ signIn }: { signIn: string }) {
  return (
    <header className="sticky top-0 z-40 bg-ink/95 text-paper backdrop-blur-sm [--btn-shadow:var(--color-paper)]">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 w-full max-w-[76rem] items-center justify-between gap-6 px-5 sm:px-8"
      >
        <a href="#top" className="flex min-h-11 items-center">
          <LeashLogo className="h-4 w-auto" />
        </a>
        <ul className="hidden items-center gap-1 md:flex">
          {ITEMS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="flex min-h-11 items-center px-3 text-[0.8125rem] text-paper/75 transition-colors duration-150 hover:text-paper"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href={signIn}
          className="btn bg-yellow text-sm text-ink font-semibold"
        >
          Sign In
        </a>
      </nav>
    </header>
  );
}
