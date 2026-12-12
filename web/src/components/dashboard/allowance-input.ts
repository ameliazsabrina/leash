import { isGnoAddress } from "@/lib/address";
import { findToken, toBase, type TokenInfo } from "@/lib/tokens";

export const PERIODS = [
  { value: "3600", label: "per hour" },
  { value: "86400", label: "per day" },
  { value: "604800", label: "per week" },
  { value: "2592000", label: "per 30 days" },
];

export const EXPIRIES = [
  { value: "1", label: "in 1 day" },
  { value: "7", label: "in 7 days" },
  { value: "30", label: "in 30 days" },
  { value: "90", label: "in 90 days" },
  { value: "0", label: "never" },
];

export interface AllowanceDraft {
  tokenKey: string;
  perPeriod: string;
  periodSec: string;
  perTxCap: string;
  expiryDays: string;
  recipients: string;
}

export const DEFAULT_DRAFT: AllowanceDraft = {
  tokenKey: "ugnot",
  perPeriod: "10",
  periodSec: "86400",
  perTxCap: "4",
  expiryDays: "7",
  recipients: "",
};

export interface ParsedAllowance {
  token: TokenInfo;
  perPeriod: bigint;
  periodSec: number;
  perTxCap: bigint;
  expiryDays: number;
  recipients: string[];
}

export type DraftErrors = Partial<Record<keyof AllowanceDraft, string>>;

export function splitRecipients(s: string): string[] {
  return s
    .split(/[\s,]+/)
    .map((r) => r.trim())
    .filter(Boolean);
}

export function parseDraft(d: AllowanceDraft): { value?: ParsedAllowance; errors: DraftErrors } {
  const errors: DraftErrors = {};
  const token = findToken(d.tokenKey);
  if (!token) errors.tokenKey = "Pick a token.";
  const decimals = token?.decimals ?? 6;
  const perPeriod = toBase(d.perPeriod, decimals);
  if (perPeriod === null) errors.perPeriod = `A positive amount, at most ${decimals} decimals.`;
  let perTxCap = 0n;
  if (d.perTxCap.trim() !== "") {
    const cap = toBase(d.perTxCap, decimals);
    if (cap === null) errors.perTxCap = `A positive amount, at most ${decimals} decimals, or leave it empty.`;
    else if (perPeriod !== null && cap > perPeriod) errors.perTxCap = "Can't be more than the period limit.";
    else perTxCap = cap;
  }
  const recipients = [...new Set(splitRecipients(d.recipients))];
  if (recipients.length > 10) errors.recipients = "At most 10 recipients.";
  else if (recipients.some((r) => !isGnoAddress(r))) {
    errors.recipients = `Not a valid g1 address: ${recipients.find((r) => !isGnoAddress(r))}`;
  }
  const expiryDays = Number(d.expiryDays);
  if (Object.keys(errors).length || !token || perPeriod === null) return { errors };
  return { errors, value: { token, perPeriod, periodSec: Number(d.periodSec), perTxCap, expiryDays, recipients } };
}
