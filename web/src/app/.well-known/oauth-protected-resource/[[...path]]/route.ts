import { generateProtectedResourceMetadata, metadataCorsOptionsRequestHandler } from "mcp-handler";
import { SUPPORTED_SCOPES, agentIdFromResource, origin } from "@/server/oauth/config";

export async function GET(_req: Request, ctx: RouteContext<"/.well-known/oauth-protected-resource/[[...path]]">): Promise<Response> {
  const { path = [] } = await ctx.params;
  const resource = `${origin()}/${path.join("/")}`;
  if (!agentIdFromResource(resource)) return Response.json({ error: "not_found" }, { status: 404 });
  const body = generateProtectedResourceMetadata({
    authServerUrls: [origin()],
    resourceUrl: resource,
    additionalMetadata: { scopes_supported: SUPPORTED_SCOPES, resource_name: "Leash agent" },
  });
  return Response.json(body, {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "max-age=300" },
  });
}

export const OPTIONS = metadataCorsOptionsRequestHandler();
