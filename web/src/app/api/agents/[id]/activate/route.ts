import { activate, agentFor, handle } from "@/server/agents/actions";

export function POST(req: Request, ctx: RouteContext<"/api/agents/[id]/activate">): Promise<Response> {
  return handle(async () => {
    const agent = await agentFor(req, (await ctx.params).id);
    const body = (await req.json().catch(() => null)) as { tokenKey?: unknown } | null;
    const status = await activate(agent, typeof body?.tokenKey === "string" ? body.tokenKey : "");
    return Response.json({ status });
  });
}
