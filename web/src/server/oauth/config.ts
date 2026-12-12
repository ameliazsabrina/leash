import "server-only";
import { ObjectId } from "mongodb";
import type { Scope } from "@/server/db/collections";
import { env } from "@/server/env";

export const SUPPORTED_SCOPES: Scope[] = ["leash:read", "leash:transfer", "leash:approval"];
export const ACCESS_TTL_SEC = 60 * 60;
export const REFRESH_TTL_SEC = 30 * 24 * 60 * 60;
export const CODE_TTL_SEC = 60;

export function origin(): string {
  return new URL(env().APP_URL).origin;
}

export function agentResource(agentId: string): string {
  return `${origin()}/api/mcp/a/${agentId}`;
}

export function resourceMetadataPath(agentId: string): string {
  return `/.well-known/oauth-protected-resource/api/mcp/a/${agentId}`;
}

export function agentIdFromResource(resource: string | null | undefined): string | null {
  if (!resource) return null;
  let u: URL;
  try {
    u = new URL(resource);
  } catch {
    return null;
  }
  if (u.origin !== origin() || u.search || u.hash) return null;
  const m = /^\/api\/mcp\/a\/([0-9a-f]{24})\/?$/.exec(u.pathname);
  return m && ObjectId.isValid(m[1]) ? m[1] : null;
}

export function parseScopes(scope: string | null | undefined): Scope[] {
  const asked = (scope ?? "").split(/\s+/).filter(Boolean);
  const picked = asked.length ? SUPPORTED_SCOPES.filter((s) => asked.includes(s)) : SUPPORTED_SCOPES;
  return [...new Set<Scope>(["leash:read", ...picked])];
}

export function authServerMetadata() {
  const o = origin();
  return {
    issuer: o,
    authorization_endpoint: `${o}/oauth/authorize`,
    token_endpoint: `${o}/api/oauth/token`,
    registration_endpoint: `${o}/api/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: SUPPORTED_SCOPES,
    client_id_metadata_document_supported: true,
    authorization_response_iss_parameter_supported: true,
  };
}
