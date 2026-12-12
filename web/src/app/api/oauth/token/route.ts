import { CORS, oauthError, preflight } from "@/server/oauth/http";
import { TokenError, exchangeCode, refresh } from "@/server/oauth/flow";

export async function POST(req: Request): Promise<Response> {
  if (!(req.headers.get("content-type") ?? "").includes("application/x-www-form-urlencoded")) {
    return oauthError("invalid_request", "Use application/x-www-form-urlencoded.");
  }
  const form = new URLSearchParams(await req.text());
  try {
    const grant = form.get("grant_type");
    const body =
      grant === "authorization_code"
        ? await exchangeCode(form)
        : grant === "refresh_token"
          ? await refresh(form)
          : null;
    if (!body) return oauthError("unsupported_grant_type", "Use authorization_code or refresh_token.");
    return Response.json(body, { headers: { ...CORS, "Cache-Control": "no-store", Pragma: "no-cache" } });
  } catch (e) {
    if (e instanceof TokenError) return oauthError(e.code, e.message, e.status);
    throw e;
  }
}

export const OPTIONS = preflight;
