import { currentOwner } from "@/server/auth/session";
import { sameOrigin } from "@/server/auth/sign-in";
import type { Scope } from "@/server/db/collections";
import { approve, checkAuthorize, errorRedirect, readAuthorizeParams } from "@/server/oauth/flow";

function see(url: string): Response {
  return new Response(null, { status: 303, headers: { Location: url, "Cache-Control": "no-store" } });
}

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  const owner = await currentOwner();
  if (!owner) return new Response("Sign in again, then retry from your client.", { status: 401 });
  const form = await req.formData();
  const get = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : null;
  };
  const check = await checkAuthorize(readAuthorizeParams(get), owner);
  if (check.kind === "fatal") return new Response(check.message, { status: 400 });
  if (check.kind === "redirect_error") return see(check.url);
  if (get("decision") !== "approve") {
    return see(errorRedirect(check.params.redirectUri, check.params.state, "access_denied", "The owner denied access."));
  }
  const granted = form.getAll("grant").filter((v): v is Scope => typeof v === "string" && check.scopes.includes(v as Scope));
  return see(await approve(check, owner, granted));
}
