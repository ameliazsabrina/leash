import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { ObjectId } from "mongodb";
import { hashToken } from "@/server/auth/bearer";
import { collections, type AgentDoc, type Scope } from "@/server/db/collections";
import { ownedAgent } from "@/server/dashboard/agents";
import { ClientError, redirectMatches, resolveClient, type ResolvedClient } from "@/server/oauth/clients";
import {
  ACCESS_TTL_SEC,
  CODE_TTL_SEC,
  REFRESH_TTL_SEC,
  SUPPORTED_SCOPES,
  agentIdFromResource,
  agentResource,
  origin,
  parseScopes,
} from "@/server/oauth/config";

export interface AuthorizeParams {
  responseType: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  state: string;
  scope: string;
  resource: string;
}

export function readAuthorizeParams(get: (k: string) => string | null | undefined): AuthorizeParams {
  return {
    responseType: get("response_type") ?? "",
    clientId: get("client_id") ?? "",
    redirectUri: get("redirect_uri") ?? "",
    codeChallenge: get("code_challenge") ?? "",
    codeChallengeMethod: get("code_challenge_method") ?? "",
    state: get("state") ?? "",
    scope: get("scope") ?? "",
    resource: get("resource") ?? "",
  };
}

export type AuthorizeCheck =
  | { kind: "fatal"; message: string }
  | { kind: "redirect_error"; url: string }
  | { kind: "ok"; client: ResolvedClient; agent: AgentDoc; scopes: Scope[]; params: AuthorizeParams };

export function errorRedirect(redirectUri: string, state: string, error: string, description?: string): string {
  const u = new URL(redirectUri);
  u.searchParams.set("error", error);
  if (description) u.searchParams.set("error_description", description);
  if (state) u.searchParams.set("state", state);
  u.searchParams.set("iss", origin());
  return u.toString();
}

export async function checkAuthorize(p: AuthorizeParams, owner: string): Promise<AuthorizeCheck> {
  let client: ResolvedClient;
  try {
    client = await resolveClient(p.clientId);
  } catch (e) {
    return { kind: "fatal", message: e instanceof ClientError ? e.message : "This client couldn't be verified." };
  }
  if (!p.redirectUri || !redirectMatches(client.metadata.redirect_uris, p.redirectUri)) {
    return { kind: "fatal", message: "The redirect address doesn't match what this client registered." };
  }
  const bad = (error: string, d: string): AuthorizeCheck => ({ kind: "redirect_error", url: errorRedirect(p.redirectUri, p.state, error, d) });
  if (p.responseType !== "code") return bad("unsupported_response_type", "Only response_type=code is supported.");
  if (p.codeChallengeMethod !== "S256" || !/^[A-Za-z0-9_-]{43}$/.test(p.codeChallenge)) {
    return bad("invalid_request", "PKCE with S256 is required.");
  }
  const agentId = agentIdFromResource(p.resource);
  if (!agentId) return bad("invalid_target", "resource must be this server's agent MCP URL.");
  const agent = await ownedAgent(owner, agentId);
  if (!agent) return { kind: "fatal", message: "That agent doesn't exist or isn't yours. Sign in with the wallet that owns it." };
  if (agent.status === "revoked") return { kind: "fatal", message: "That agent is revoked. Create a new agent and connect the client to it." };
  return { kind: "ok", client, agent, scopes: SUPPORTED_SCOPES, params: p };
}

export async function approve(check: Extract<AuthorizeCheck, { kind: "ok" }>, owner: string, granted: Scope[]): Promise<string> {
  const scopes = [...new Set<Scope>(["leash:read", ...granted.filter((s) => SUPPORTED_SCOPES.includes(s))])];
  const { oauthClients, oauthCodes } = await collections();
  const now = new Date();
  await oauthClients.updateOne(
    { clientId: check.client.clientId, agentId: check.agent._id },
    {
      $set: { kind: check.client.kind, metadata: check.client.metadata, ownerAddress: owner, scopes, approvedAt: now },
      $unset: { revokedAt: "" },
      $setOnInsert: { _id: new ObjectId(), createdAt: now },
    },
    { upsert: true },
  );
  const code = randomBytes(32).toString("base64url");
  await oauthCodes.insertOne({
    _id: new ObjectId(),
    codeHash: hashToken(code),
    clientId: check.client.clientId,
    agentId: check.agent._id,
    ownerAddress: owner,
    redirectUri: check.params.redirectUri,
    codeChallenge: check.params.codeChallenge,
    resource: agentResource(check.agent._id.toHexString()),
    scopes,
    expiresAt: new Date(now.getTime() + CODE_TTL_SEC * 1000),
  });
  const u = new URL(check.params.redirectUri);
  u.searchParams.set("code", code);
  if (check.params.state) u.searchParams.set("state", check.params.state);
  u.searchParams.set("iss", origin());
  return u.toString();
}

export class TokenError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

function s256(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

function sameString(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

async function liveGrant(clientId: string, agentId: ObjectId): Promise<void> {
  const { oauthClients, agents } = await collections();
  const [grant, agent] = await Promise.all([
    oauthClients.findOne({ clientId, agentId }),
    agents.findOne({ _id: agentId }),
  ]);
  if (!grant || grant.revokedAt || !grant.approvedAt) throw new TokenError("invalid_grant", "The owner revoked this client.");
  if (!agent || agent.status === "revoked" || agent.ownerAddress !== grant.ownerAddress) {
    throw new TokenError("invalid_grant", "The agent is revoked.");
  }
}

async function issuePair(clientId: string, agentId: ObjectId, scopes: Scope[]) {
  const access = `lsa_${randomBytes(32).toString("base64url")}`;
  const refresh = `lsr_${randomBytes(32).toString("base64url")}`;
  const now = Date.now();
  const { oauthTokens } = await collections();
  await oauthTokens.insertMany([
    { _id: new ObjectId(), tokenHash: hashToken(access), kind: "access", agentId, clientId, scopes, expiresAt: new Date(now + ACCESS_TTL_SEC * 1000), createdAt: new Date(now) },
    { _id: new ObjectId(), tokenHash: hashToken(refresh), kind: "refresh", agentId, clientId, scopes, expiresAt: new Date(now + REFRESH_TTL_SEC * 1000), createdAt: new Date(now) },
  ]);
  return { access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL_SEC, refresh_token: refresh, scope: scopes.join(" ") };
}

export async function exchangeCode(f: URLSearchParams) {
  const code = f.get("code") ?? "";
  const verifier = f.get("code_verifier") ?? "";
  const clientId = f.get("client_id") ?? "";
  const redirectUri = f.get("redirect_uri") ?? "";
  const resource = f.get("resource");
  if (!code || !clientId || !redirectUri) throw new TokenError("invalid_request", "code, client_id and redirect_uri are required.");
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) throw new TokenError("invalid_request", "A valid code_verifier is required.");
  const { oauthCodes } = await collections();
  const doc = await oauthCodes.findOneAndDelete({ codeHash: hashToken(code), expiresAt: { $gt: new Date() } });
  if (!doc) throw new TokenError("invalid_grant", "The code is invalid, expired or already used.");
  if (doc.clientId !== clientId) throw new TokenError("invalid_grant", "The code was issued to another client.");
  if (doc.redirectUri !== redirectUri) throw new TokenError("invalid_grant", "redirect_uri doesn't match the authorization request.");
  if (!sameString(s256(verifier), doc.codeChallenge)) throw new TokenError("invalid_grant", "PKCE verification failed.");
  if (resource && resource.replace(/\/$/, "") !== doc.resource) throw new TokenError("invalid_target", "resource doesn't match the authorization request.");
  await liveGrant(clientId, doc.agentId);
  return issuePair(clientId, doc.agentId, doc.scopes);
}

export async function refresh(f: URLSearchParams) {
  const token = f.get("refresh_token") ?? "";
  const clientId = f.get("client_id") ?? "";
  if (!token || !clientId) throw new TokenError("invalid_request", "refresh_token and client_id are required.");
  const { oauthTokens } = await collections();
  const doc = await oauthTokens.findOne({ tokenHash: hashToken(token), kind: "refresh" });
  if (!doc || doc.clientId !== clientId) throw new TokenError("invalid_grant", "Unknown refresh token.");
  if (doc.revokedAt) {
    await oauthTokens.updateMany(
      { agentId: doc.agentId, clientId: doc.clientId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );
    throw new TokenError("invalid_grant", "Refresh token was already used. All tokens for this client were revoked.");
  }
  if (doc.expiresAt && doc.expiresAt.getTime() <= Date.now()) throw new TokenError("invalid_grant", "Refresh token expired.");
  const rotated = await oauthTokens.updateOne({ _id: doc._id, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
  if (!rotated.modifiedCount) throw new TokenError("invalid_grant", "Refresh token was already used.");
  await liveGrant(clientId, doc.agentId);
  const asked = f.get("scope");
  const scopes = asked ? doc.scopes.filter((s) => parseScopes(asked).includes(s)) : doc.scopes;
  return issuePair(clientId, doc.agentId, scopes.length ? scopes : ["leash:read"]);
}
