import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LeashLogo } from "@/app/_landing/LeashLogo";
import { Window } from "@/app/_landing/Window";
import { Button } from "@/components/ui/button";
import { currentOwner } from "@/server/auth/session";
import type { Scope } from "@/server/db/collections";
import { allowancesOf } from "@/server/dashboard/agents";
import { checkAuthorize, readAuthorizeParams } from "@/server/oauth/flow";
import { ApproveButton } from "./ApproveButton";
import { ConsentScopes } from "./ConsentScopes";

export const metadata: Metadata = { title: "Connect a client · Leash", robots: { index: false } };

export const instant = false;

const SCOPE_TEXT: Record<Scope, { title: string; body: string }> = {
  "leash:read": { title: "Read", body: "See this agent's budget, balances and payment history. Always included." },
  "leash:transfer": { title: "Pay", body: "Send payments within the allowance. The realm refuses anything over it." },
  "leash:approval": { title: "Ask for approval", body: "Send you requests for payments the allowance doesn't cover." },
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-5 py-16">
      <Link href="/" className="flex min-h-11 items-center" aria-label="Leash home">
        <LeashLogo className="h-5 w-auto" />
      </Link>
      {children}
    </main>
  );
}

export default async function AuthorizePage({ searchParams }: PageProps<"/oauth/authorize">) {
  const sp = await searchParams;
  const get = (k: string) => {
    const v = sp[k];
    return typeof v === "string" ? v : null;
  };
  const params = readAuthorizeParams(get);
  const owner = await currentOwner();
  if (!owner) {
    const qs = new URLSearchParams(
      Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string"),
    ).toString();
    redirect(`/sign-in?next=${encodeURIComponent(`/oauth/authorize?${qs}`)}`);
  }
  const check = await checkAuthorize(params, owner);
  if (check.kind === "redirect_error") redirect(check.url);
  if (check.kind === "fatal") {
    return (
      <Shell>
        <Window title="can't connect" className="w-full max-w-lg">
          <div className="flex flex-col gap-4 p-6">
            <p className="text-sm leading-relaxed">{check.message}</p>
            <Link href="/agents" className="w-fit text-sm underline underline-offset-2">
              Go to your agents
            </Link>
          </div>
        </Window>
      </Shell>
    );
  }

  const { client, agent, scopes } = check;
  const redirectHost = (() => {
    const u = new URL(params.redirectUri);
    return u.host || u.protocol;
  })();
  const allowances = await allowancesOf(agent);

  return (
    <Shell>
      <Window title="connect a client" aside={client.kind === "cimd" ? "verified by URL" : "self-registered"} className="w-full max-w-xl">
        <form method="post" action="/api/oauth/authorize" className="flex flex-col gap-6 p-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-xl font-bold tracking-tight">
              {client.metadata.client_name ?? "An MCP client"} wants to act as{" "}
              <span className="bg-ink px-1.5 text-paper">{agent.name}</span>
            </h1>
            <p className="text-xs text-ink/60">
              Sends you back to <strong className="text-ink">{redirectHost}</strong>
              {client.kind === "cimd" && (
                <>
                  {" "}
                  · client id <code className="break-all">{client.clientId}</code>
                </>
              )}
            </p>
            {client.kind === "dcr" && (
              <p className="text-xs text-ink/60">
                This client named itself. Only approve if you just started connecting it.
              </p>
            )}
          </div>

          <div className="rounded-md border-[1.5px] border-ink bg-paper p-4 text-sm">
            <p className="mb-2 text-xs text-ink/60">Its budget, enforced on chain</p>
            {allowances.length === 0 ? (
              <p>No allowance yet, so it can&apos;t pay anything.</p>
            ) : (
              <ul className="flex flex-col gap-1 tabular-nums">
                {allowances.map((a) => (
                  <li key={a.token}>
                    {a.per_period} {a.token} per {a.period_seconds === 86400 ? "day" : `${a.period_seconds} s`}
                    {a.per_transfer_cap && `, at most ${a.per_transfer_cap} per payment`}
                    {a.recipients.length > 0 && `, to ${a.recipients.length} allowed ${a.recipients.length === 1 ? "address" : "addresses"}`}
                  </li>
                ))}
              </ul>
            )}
            {agent.status === "paused" && <p className="mt-2">Paused: it can&apos;t pay until you resume it.</p>}
          </div>

          <ConsentScopes scopes={scopes} text={SCOPE_TEXT} />

          {Object.entries(params).map(([k, v]) => (
            <input key={k} type="hidden" name={k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)} value={v} />
          ))}
          <div className="flex flex-wrap gap-3">
            <ApproveButton agentHref={`/agents/${String(agent._id)}`} />
            <Button type="submit" name="decision" value="deny" variant="outline">
              Deny
            </Button>
          </div>
          <p className="text-xs text-ink/60">
            You can disconnect it any time from the agent page. Access lasts an hour and renews for up to 30 days.
          </p>
        </form>
      </Window>
    </Shell>
  );
}
