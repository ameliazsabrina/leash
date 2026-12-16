"use client";

import { useRouter } from "next/navigation";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/sign-in");
        router.refresh();
      }}
      className="flex min-h-11 items-center whitespace-nowrap text-[0.8125rem] text-paper/75 hover:text-paper sm:px-2"
    >
      Sign out
    </button>
  );
}
