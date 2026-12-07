// Browser-side copy of the checks Spend runs in contracts/r/leash/v2/spend.gno, in the same order.
// Amounts are whole GNOT. Expiry and deadline are left out: the demo allowance never expires.

export const MERCHANT = "merchant.gno";
export const UNKNOWN = "g1…unknown";

export type RefusalCode = "ErrNoAllowance" | "ErrRecipient" | "ErrOverTxCap" | "ErrOverLimit";

export type Settings = {
  perPeriod: number;
  capOn: boolean;
  perTxCap: number;
  allowlistOn: boolean;
  revoked: boolean;
};

export type Payment = { amount: number; to: string };

export type Outcome = { ok: true; spent: number } | { ok: false; code: RefusalCode };

/** The demo-story allowance from build-plan.md: 10 GNOT a day, 4 GNOT per transfer, merchant only. */
export const DEFAULTS: Settings = {
  perPeriod: 10,
  capOn: true,
  perTxCap: 4,
  allowlistOn: true,
  revoked: false,
};

/** The scripted payments, looped. One day passes each time the queue wraps. */
export const QUEUE: Payment[] = [
  { amount: 3, to: MERCHANT },
  { amount: 5, to: MERCHANT },
  { amount: 4, to: MERCHANT },
  { amount: 1, to: UNKNOWN },
  { amount: 4, to: MERCHANT },
  { amount: 2, to: MERCHANT },
];

/** Returns the new amount spent this period, or the error code the realm would panic with. */
export function check(s: Settings, spent: number, p: Payment): Outcome {
  if (s.revoked) return { ok: false, code: "ErrNoAllowance" };
  if (s.allowlistOn && p.to !== MERCHANT) return { ok: false, code: "ErrRecipient" };
  if (s.capOn && p.amount > s.perTxCap) return { ok: false, code: "ErrOverTxCap" };
  if (spent > s.perPeriod - p.amount) return { ok: false, code: "ErrOverLimit" };
  return { ok: true, spent: spent + p.amount };
}
