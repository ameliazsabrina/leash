import Link from "next/link";
import { Suspense } from "react";
import { LeashLogo } from "@/app/_landing/LeashLogo";
import { Address } from "@/components/dashboard/Address";
import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { SignOutButton } from "@/components/dashboard/SignOutButton";
import { currentOwner } from "@/server/auth/session";

const NAV = [
  { href: "/dashboard", label: "Overview" },
  { href: "/agents", label: "Agents" },
  { href: "/vault", label: "Vault" },
];

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="sticky top-0 z-40 bg-ink text-paper [--btn-shadow:var(--color-paper)]">
        <nav
          aria-label="Dashboard"
          className="mx-auto flex h-14 w-full max-w-[76rem] items-center justify-between gap-2 px-5 sm:gap-4 sm:px-8"
        >
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/" className="flex min-h-11 items-center" aria-label="Leash home">
              <LeashLogo className="h-3 w-auto min-[360px]:h-4" />
            </Link>
            <DashboardNav items={NAV} />
          </div>
          <Suspense fallback={null}>
            <Owner />
          </Suspense>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-[76rem] flex-1 px-5 py-10 sm:px-8">{children}</main>
    </>
  );
}

async function Owner() {
  const owner = await currentOwner();
  if (!owner) return null;
  return (
    <div className="flex items-center gap-2 text-paper/80">
      <span className="hidden sm:inline">
        <Address value={owner} />
      </span>
      <SignOutButton />
    </div>
  );
}
