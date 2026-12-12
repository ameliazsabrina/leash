import { agentFor, disconnect, handle } from "@/server/agents/actions";

export function DELETE(req: Request, ctx: RouteContext<"/api/agents/[id]/connections/[cid]">): Promise<Response> {
  return handle(async () => {
    const { id, cid } = await ctx.params;
    const agent = await agentFor(req, id);
    await disconnect(agent, new URL(req.url).searchParams.get("kind") ?? "", cid);
    return new Response(null, { status: 204 });
  });
}
