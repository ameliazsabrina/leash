import { agentFor, handle, newBearer } from "@/server/agents/actions";

export function POST(req: Request, ctx: RouteContext<"/api/agents/[id]/tokens">): Promise<Response> {
  return handle(async () => {
    const agent = await agentFor(req, (await ctx.params).id);
    const body = (await req.json().catch(() => null)) as { readOnly?: unknown } | null;
    const token = await newBearer(agent, body?.readOnly === true);
    return Response.json({ token }, { status: 201, headers: { "Cache-Control": "no-store" } });
  });
}
