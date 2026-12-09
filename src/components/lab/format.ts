// Number formats for the Lab (Pakistani grouping: 1,20,000 is written 120,000 here for
// readability, matching how Ads Manager shows numbers in English).
export const fmtNum = (n: number) => Math.round(n).toLocaleString("en-US");
export const fmtPkr = (n: number | null | undefined, digits = 0) =>
  n == null ? "–" : `PKR ${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const fmtPct = (n: number) => `${n.toFixed(2)}%`;
export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1)}K`;
  return String(Math.round(n));
}
