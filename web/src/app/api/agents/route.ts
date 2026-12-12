import { createAgent } from "@/server/agents/create";
import { HttpError, handle, ownerFor } from "@/server/agents/actions";
import { findToken } from "@/server/chain/tokens";

export function POST(req: Request): Promise<Response> {
  return handle(async () => {
    const owner = await ownerFor(req);
    const body = (await req.json().catch(() => null)) as { name?: unknown; tokenKey?: unknown } | null;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!/^[\w .-]{1,40}$/.test(name)) throw new HttpError(400, "Name: 1 to 40 letters, digits, spaces, dots, dashes or underscores.");
    const token = typeof body?.tokenKey === "string" ? findToken(body.tokenKey) : undefined;
    if (body?.tokenKey !== undefined && !token) throw new HttpError(400, "Unknown token.");
    const { agentId, agentAddress } = await createAgent(owner, name, token ? [token.key] : []);
    return Response.json({ id: agentId.toHexString(), address: agentAddress }, { status: 201 });
  });
}
