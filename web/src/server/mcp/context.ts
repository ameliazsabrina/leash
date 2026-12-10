import "server-only";
import type { AgentAuth } from "@/server/auth/bearer";
import { TOKENS, type TokenInfo } from "@/server/chain/tokens";
import { env } from "@/server/env";

export type ToolContext = AgentAuth;

export function jsonResult(value: object) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
    structuredContent: value as Record<string, unknown>,
  };
}

function gnowebBase(): string {
  return (process.env.NEXT_PUBLIC_GNOWEB_URL || "https://onyx.testnets.gno.land").trim().replace(/\/+$/, "");
}

export function agentPageUrl(agentAddress: string): string {
  return `${gnowebBase()}${env().LEASH_REALM_PATH.replace(/^gno\.land/, "")}:agent/${agentAddress}`;
}

export function txUrl(hash: string): string | undefined {
  const tpl = process.env.TX_EXPLORER_URL;
  return tpl ? tpl.replace("{hash}", hash) : undefined;
}

export function agentTokens(ctx: ToolContext): TokenInfo[] {
  return TOKENS.filter((t) => ctx.agent.tokenKeys.includes(t.key));
}

export function isoFromUnix(sec: string | number): string | undefined {
  const n = Number(sec);
  return n > 0 ? new Date(n * 1000).toISOString() : undefined;
}

export const LOW_GAS_UGNOT = 1_000_000n;
