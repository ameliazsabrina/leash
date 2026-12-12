import { clearSession } from "@/server/auth/session";
import { sameOrigin } from "@/server/auth/sign-in";

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  await clearSession();
  return new Response(null, { status: 204 });
}
