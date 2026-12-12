import { HttpError, agentFor, handle, setPaused } from "@/server/agents/actions";

export function POST(req: Request, ctx: RouteContext<"/api/agents/[id]/status">): Promise<Response> {
  return handle(async () => {
    const agent = await agentFor(req, (await ctx.params).id);
    const body = (await req.json().catch(() => null)) as { action?: unknown } | null;
    if (body?.action !== "pause" && body?.action !== "resume") throw new HttpError(400, "action must be pause or resume.");
    await setPaused(agent, body.action === "pause");
    return Response.json({ status: body.action === "pause" ? "paused" : "active" });
  });
}
