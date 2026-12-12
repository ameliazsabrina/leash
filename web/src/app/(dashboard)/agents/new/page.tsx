import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/dashboard/PageHead";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOwner } from "@/server/auth/session";
import { NewAgentFlow } from "./NewAgentFlow";

export const metadata: Metadata = { title: "New agent · Leash" };

export default function NewAgentPage() {
  return (
    <>
      <PageHead eyebrow="agents / new" title="Create an agent" />
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-3xl" />}>
        <Flow />
      </Suspense>
    </>
  );
}

async function Flow() {
  const owner = await requireOwner("/agents/new");
  return <NewAgentFlow owner={owner} />;
}
