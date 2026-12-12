import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/dashboard/PageHead";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOwner } from "@/server/auth/session";
import { vaultBalances } from "@/server/dashboard/vault";
import { VaultToken } from "./VaultToken";

export const metadata: Metadata = { title: "Vault · Leash" };

export default function VaultPage() {
  return (
    <>
      <PageHead eyebrow="vault" title="Your vault" />
      <p className="mb-8 max-w-2xl text-sm leading-relaxed text-ink/70">
        Agents spend from here, within the limits you set. Deposits and withdrawals are signed by you in Adena; only you
        can withdraw.
      </p>
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <Balances />
      </Suspense>
    </>
  );
}

async function Balances() {
  const owner = await requireOwner("/vault");
  const tokens = await vaultBalances(owner);
  return (
    <div className="grid gap-8 md:grid-cols-2">
      {tokens.map((t) => (
        <VaultToken key={t.key} owner={owner} token={t} />
      ))}
    </div>
  );
}
