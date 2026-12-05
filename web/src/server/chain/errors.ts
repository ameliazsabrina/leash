import "server-only";

/**
 * Error codes the leash realm panics with (contracts/r/leash/v1/errors.gno).
 * Keep this list and the realm's in step: add codes, never rename.
 */
export const LEASH_ERRORS = {
  ErrNoAllowance: "This agent has no allowance for that token. The owner may have revoked it.",
  ErrExpired: "This agent's allowance has expired. Ask the owner to renew it.",
  ErrDeadline: "The payment deadline passed before the transaction was included.",
  ErrRecipient: "That recipient is not on this agent's allowlist.",
  ErrOverTxCap: "That amount is over this agent's per-transfer cap.",
  ErrOverLimit: "That amount would go over this agent's limit for the current period.",
  ErrInsufficient: "The owner's vault does not hold enough of that token.",
  ErrInvalidAmount: "The amount must be a positive whole number of base units.",
  ErrInvalidPeriod: "The period must be positive.",
  ErrNotOwner: "Only the agent's owner can do that.",
  ErrAgentTaken: "That agent address already belongs to another owner.",
  ErrUnknownToken: "The vault does not support that token.",
  ErrNotUser: "That call must come directly from a user account.",
  ErrBadDenom: "Only ugnot can be deposited.",
  ErrTooManyRecipients: "The recipient allowlist is too long.",
  ErrOverflow: "That deposit would push the vault balance past the largest amount it can hold.",
} as const;

export type LeashErrorCode = keyof typeof LEASH_ERRORS;

export interface Refusal {
  code: LeashErrorCode;
  message: string;
}

/** Finds a leash error code in a panic or simulation error message. */
export function parseRefusal(raw: string): Refusal | null {
  const match = raw.match(/\b(Err[A-Za-z]+):/);
  if (!match || !(match[1] in LEASH_ERRORS)) return null;
  const code = match[1] as LeashErrorCode;
  return { code, message: LEASH_ERRORS[code] };
}
