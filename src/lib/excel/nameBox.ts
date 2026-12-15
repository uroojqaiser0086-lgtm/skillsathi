// What the name box points at: an optional sheet (by index) and a cell range.
import { parseRange, type RangeRef } from "./engine";

export function nameBoxTarget(txt: string, sheetNames: string[]): { sheet: number | null; range: RangeRef | null } {
  const t = txt.trim();
  const bang = t.lastIndexOf("!");
  const sh = bang >= 0 ? t.slice(0, bang).replace(/'/g, "").toLowerCase() : null;
  const rg = bang >= 0 ? t.slice(bang + 1) : t;
  const i = sh === null ? -1 : sheetNames.findIndex((n) => n.toLowerCase() === sh);
  return { sheet: i >= 0 ? i : null, range: parseRange(rg.toUpperCase()) };
}
