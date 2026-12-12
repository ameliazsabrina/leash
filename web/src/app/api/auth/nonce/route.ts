import { createNonce, sameOrigin } from "@/server/auth/sign-in";

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { address?: unknown } | null;
  const address = typeof body?.address === "string" ? body.address : "";
  const out = await createNonce(address);
  if (!out) return Response.json({ error: "That isn't a valid g1 address." }, { status: 400 });
  return Response.json(out, { headers: { "Cache-Control": "no-store" } });
}
