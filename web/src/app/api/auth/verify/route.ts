import type { ArbitraryProof } from "@/server/auth/adena-sig";
import { setSession } from "@/server/auth/session";
import { consumeNonce, sameOrigin } from "@/server/auth/sign-in";

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as
    | { address?: unknown; nonce?: unknown; proof?: ArbitraryProof }
    | null;
  const address = typeof body?.address === "string" ? body.address : "";
  const nonce = typeof body?.nonce === "string" ? body.nonce : "";
  if (!body?.proof || !(await consumeNonce(address, nonce, body.proof))) {
    return Response.json({ error: "The signature didn't check out, or the request expired. Try again." }, { status: 401 });
  }
  await setSession(address);
  return Response.json({ address });
}
