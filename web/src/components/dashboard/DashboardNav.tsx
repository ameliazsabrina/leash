"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function DashboardNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <ul className="flex items-center">
      {items.map((n) => {
        const current = path === n.href || path.startsWith(`${n.href}/`);
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={current ? "page" : undefined}
              className={`flex min-h-11 items-center border-b-2 px-1 min-[360px]:px-1.5 sm:px-3 text-[0.8125rem] transition-colors duration-150 ${
                current ? "border-yellow text-paper" : "border-transparent text-paper/75 hover:text-paper"
              }`}
            >
              {n.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
