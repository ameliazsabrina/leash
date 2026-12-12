import { agentFor, handle, markRevoked } from "@/server/agents/actions";

export function POST(req: Request, ctx: RouteContext<"/api/agents/[id]/revoke">): Promise<Response> {
  return handle(async () => {
    const agent = await agentFor(req, (await ctx.params).id);
    await markRevoked(agent);
    return Response.json({ status: "revoked" });
  });
}
