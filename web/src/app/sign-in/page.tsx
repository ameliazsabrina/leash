import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LeashLogo } from "@/app/_landing/LeashLogo";
import { SignInPanel } from "./SignInPanel";

export const metadata: Metadata = { title: "Sign in · Leash" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-5 py-16">
      <Link href="/" className="flex min-h-11 items-center" aria-label="Leash home">
        <LeashLogo className="h-5 w-auto" />
      </Link>
      <Suspense fallback={<div className="card h-64 w-full max-w-md" />}>
        <Next searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Next({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const { next } = await searchParams;
  return <SignInPanel next={typeof next === "string" ? next : undefined} />;
}
