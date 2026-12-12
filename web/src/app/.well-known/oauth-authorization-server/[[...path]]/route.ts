import { metadataCorsOptionsRequestHandler } from "mcp-handler";
import { authServerMetadata } from "@/server/oauth/config";

export function GET(): Response {
  return Response.json(authServerMetadata(), {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "max-age=300" },
  });
}

export const OPTIONS = metadataCorsOptionsRequestHandler();
