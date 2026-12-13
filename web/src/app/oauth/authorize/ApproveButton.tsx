"use client";

import { Button } from "@/components/ui/button";

// The approval posts into a new tab, which follows the redirect to the client's callback and hands it the code.
// This tab then moves to the agent page, so the owner lands back in Leash instead of on the client's callback page.
export function ApproveButton({ agentHref }: { agentHref: string }) {
  return (
    <Button
      type="submit"
      name="decision"
      value="approve"
      formTarget="_blank"
      onClick={() => {
        setTimeout(() => window.location.assign(agentHref), 500);
      }}
    >
      Approve
    </Button>
  );
}
