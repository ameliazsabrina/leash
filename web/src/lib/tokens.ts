export interface TokenInfo {
  symbol: string;
  key: string;
  decimals: number;
  name: string;
  faucet?: string;
}

export const TOKENS: readonly TokenInfo[] = [
  { symbol: "GNOT", key: "ugnot", decimals: 6, name: "Gno.land native coin" },
  { symbol: "lshUSD", key: "gno.land/r/nym-leash001/lshusd.lshUSD", decimals: 6, name: "Leash Test USD", faucet: "1000000000" },
];

export function findToken(nameOrKey: string): TokenInfo | undefined {
  const lower = nameOrKey.toLowerCase();
  return TOKENS.find((t) => t.symbol.toLowerCase() === lower || t.key === nameOrKey);
}

const INT64_MAX = (1n << 63n) - 1n;

export function toBase(amount: string, decimals: number): bigint | null {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(amount.trim());
  if (!m) return null;
  const frac = m[2] ?? "";
  if (frac.length > decimals) return null;
  const base = BigInt(m[1] + frac.padEnd(decimals, "0"));
  if (base <= 0n || base > INT64_MAX) return null;
  return base;
}

export function fromBase(base: bigint | string, decimals: number): string {
  const n = BigInt(base);
  const neg = n < 0n;
  const s = (neg ? -n : n).toString().padStart(decimals + 1, "0");
  const whole = s.slice(0, s.length - decimals);
  const frac = s.slice(s.length - decimals).replace(/0+$/, "");
  return (neg ? "-" : "") + (frac ? `${whole}.${frac}` : whole);
}

export function formatAmount(base: bigint | string, decimals: number, maxFrac = 6): string {
  const [whole, frac = ""] = fromBase(base, decimals).split(".");
  const w = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const f = frac.slice(0, maxFrac).replace(/0+$/, "");
  return f ? `${w}.${f}` : w;
}

export interface TokenBalances {
  symbol: string;
  key: string;
  decimals: number;
  vault: string;
  wallet: string;
  faucet?: string;
}
