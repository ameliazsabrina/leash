// Browser-side copy of the checks Spend runs in contracts/r/leash/v2/spend.gno, in the same order.
// Amounts are whole tokens. Expiry and deadline are left out: the demo allowance never expires.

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

export type Purchase = Payment & { item: string };

type Demo = { defaults: Settings; step: number; max: number; day: Purchase[] };

/**
 * The realm keeps one allowance per agent and token, so each has its own rules and its own day.
 * GNOT is the demo-story allowance from build-plan.md. `max` lets the whole day through.
 */
export const DEMOS = {
  GNOT: {
    defaults: { perPeriod: 10, capOn: true, perTxCap: 4, allowlistOn: true, revoked: false },
    step: 1,
    max: 20,
    day: [
      { item: "Notebook", amount: 3, to: MERCHANT },
      { item: "Headphones", amount: 5, to: MERCHANT },
      { item: "Paint set", amount: 4, to: MERCHANT },
      { item: "Surprise invoice", amount: 1, to: UNKNOWN },
      { item: "Desk lamp", amount: 4, to: MERCHANT },
      { item: "Stickers", amount: 2, to: MERCHANT },
    ],
  },
  lshUSD: {
    defaults: { perPeriod: 20, capOn: true, perTxCap: 8, allowlistOn: true, revoked: false },
    step: 2,
    max: 40,
    day: [
      { item: "Domain name", amount: 8, to: MERCHANT },
      { item: "Surprise invoice", amount: 2, to: UNKNOWN },
      { item: "Stock photos", amount: 6, to: MERCHANT },
      { item: "Laptop stand", amount: 12, to: MERCHANT },
      { item: "Web hosting", amount: 7, to: MERCHANT },
      { item: "Font licence", amount: 5, to: MERCHANT },
    ],
  },
} satisfies Record<string, Demo>;

export type DemoToken = keyof typeof DEMOS;

/** Returns the new amount spent this period, or the error code the realm would panic with. */
export function check(s: Settings, spent: number, p: Payment): Outcome {
  if (s.revoked) return { ok: false, code: "ErrNoAllowance" };
  if (s.allowlistOn && p.to !== MERCHANT) return { ok: false, code: "ErrRecipient" };
  if (s.capOn && p.amount > s.perTxCap) return { ok: false, code: "ErrOverTxCap" };
  if (spent > s.perPeriod - p.amount) return { ok: false, code: "ErrOverLimit" };
  return { ok: true, spent: spent + p.amount };
}

export type Verdict = Purchase & { outcome: Outcome; left: number };

/** Runs the payments in order. `left` is what remained of the limit when each was tried. */
export function runDay(s: Settings, day: Purchase[]): { verdicts: Verdict[]; spent: number } {
  let spent = 0;
  const verdicts = day.map((p) => {
    const left = s.perPeriod - spent;
    const outcome = check(s, spent, p);
    if (outcome.ok) spent = outcome.spent;
    return { ...p, outcome, left };
  });
  return { verdicts, spent };
}
