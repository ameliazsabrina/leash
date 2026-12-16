import "server-only";
import { LEASH_ERRORS, type LeashErrorCode } from "@/server/chain/errors";

export type ServerRefusalCode = "AGENT_PAUSED" | "RATE_LIMITED" | "IN_FLIGHT" | "LOW_GAS" | "INVALID_INPUT";
export type RefusalCode = LeashErrorCode | ServerRefusalCode;

export interface Refusal {
  code: RefusalCode;
  message: string;
  retryable: boolean;
  retry_after?: string;
  hint: string;
}

const SERVER_MESSAGES: Record<ServerRefusalCode, string> = {
  AGENT_PAUSED: "This agent is paused.",
  RATE_LIMITED: "Too many calls from this agent.",
  IN_FLIGHT: "Another payment from this agent is still pending.",
  LOW_GAS: "The agent's GNOT for network fees is too low.",
  INVALID_INPUT: "The token, address or amount is not valid.",
};

const HINTS: Partial<Record<RefusalCode, { retryable: boolean; hint: string }>> = {
  ErrNoAllowance: { retryable: false, hint: "Stop. Tell the user the owner has not given (or has revoked) a budget for this token." },
  ErrExpired: { retryable: false, hint: "Stop. The owner must renew the allowance." },
  ErrDeadline: { retryable: true, hint: "Rebuild and resend." },
  ErrRecipient: { retryable: false, hint: "Recipient is not allowed. Tell the user; only the owner can change the allowlist. Never look for another way to reach that address." },
  ErrOverTxCap: { retryable: false, hint: "Tell the user the per-transfer cap. Split only if the user explicitly agrees." },
  ErrOverLimit: { retryable: true, hint: "Wait until the window resets, pay a smaller amount, or tell the user the owner can raise the limit." },
  ErrInsufficient: { retryable: false, hint: "The owner's vault is short. Tell the user the owner must deposit." },
  ErrInvalidAmount: { retryable: false, hint: "Fix the amount." },
  ErrOverflow: { retryable: false, hint: "Stop and tell the user; this cannot happen with real amounts." },
  AGENT_PAUSED: { retryable: false, hint: "Stop. Tell the user this agent is paused; only the owner can resume it." },
  RATE_LIMITED: { retryable: true, hint: "Slow down." },
  IN_FLIGHT: { retryable: true, hint: "Check get_activity, then retry once in a few seconds." },
  LOW_GAS: { retryable: false, hint: "Tell the user the owner must top up the agent's GNOT for fees." },
  INVALID_INPUT: { retryable: false, hint: "Fix the token, address or amount format." },
};

export function refusal(code: RefusalCode, opts: { retryAfter?: Date; detail?: string } = {}): Refusal {
  const message =
    opts.detail ?? (code in LEASH_ERRORS ? LEASH_ERRORS[code as LeashErrorCode] : SERVER_MESSAGES[code as ServerRefusalCode]);
  const h = HINTS[code] ?? { retryable: false, hint: "Stop and tell the user." };
  return {
    code,
    message,
    retryable: h.retryable,
    ...(opts.retryAfter ? { retry_after: opts.retryAfter.toISOString() } : {}),
    hint: h.hint,
  };
}
