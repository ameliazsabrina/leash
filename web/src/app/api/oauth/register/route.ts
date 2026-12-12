import { ClientError, registerClient } from "@/server/oauth/clients";
import { CORS, oauthError, preflight } from "@/server/oauth/http";

export async function POST(req: Request): Promise<Response> {
  const text = await req.text();
  if (text.length > 16 * 1024) return oauthError("invalid_client_metadata", "Registration is too large.");
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text);
  } catch {
    return oauthError("invalid_client_metadata", "Body must be JSON.");
  }
  try {
    const doc = await registerClient(raw);
    return Response.json(
      {
        client_id: doc.clientId,
        client_id_issued_at: Math.floor(doc.createdAt.getTime() / 1000),
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        ...doc.metadata,
      },
      { status: 201, headers: { ...CORS, "Cache-Control": "no-store" } },
    );
  } catch (e) {
    if (e instanceof ClientError) return oauthError(e.message.startsWith("redirect_uris") ? "invalid_redirect_uri" : "invalid_client_metadata", e.message);
    throw e;
  }
}

export const OPTIONS = preflight;
