// Shared building blocks for Excel Lab exercises.
import type { Bi } from "../types";
import { Calc, addr, colIndex, display, parseRange, type Cell, type ChartType, type Scalar, type Sheet, type Workbook } from "@/lib/excel/engine";
import { chartData, makeSheet } from "@/lib/excel/tools";
import { BUSINESSES, seedRand, txnHeader, txnRow, type Business, type Txn } from "@/lib/excel/datasets";
import { bi, close, fail, pass, perturb, rawColumn, sheetIdx, show, valuesRightOf, type TaskResult } from "@/lib/excel/checks";

export { bi };
export const H = (en: string, ur: string): Bi => ({ en, ur });

export function chooseBiz(seed: number, ids: string[]): Business {
  const r = seedRand(seed, "biz");
  return BUSINESSES[ids[Math.floor(r() * ids.length)]];
}

export const PKR = { num: "pkr" as const };
export const PCT = { num: "percent" as const, dp: 1 };
export const LABEL = { bold: true };
export const ANSWER = { fill: "#fff7d6" };

/** Transactions sheet: A Order ID, B Date, C Branch, D Code, E Product, F Category, G Qty, H Unit Price, [I Revenue]. */
export function txnSheet(name: string, rows: Txn[], opts: { revenue?: boolean; cost?: Business } = {}): Sheet {
  const head = [...txnHeader];
  if (opts.revenue) head.push("Revenue");
  if (opts.cost) head.push("Unit Cost", "Cost", "Profit");
  const data: (string | number | null)[][] = [head];
  rows.forEach((t, i) => {
    const r = i + 2;
    const row = txnRow(t);
    if (opts.revenue) row.push(`=G${r}*H${r}`);
    if (opts.cost) {
      const p = opts.cost.products.find((x) => x.code === t.code)!;
      row.push(p.cost, `=G${r}*J${r}`, `=I${r}-K${r}`);
    }
    data.push(row);
  });
  const sh = makeSheet(name, data, { minCols: 16 });
  for (let r = 2; r <= rows.length + 1; r++) {
    if (sh.cells[`B${r}`]) sh.cells[`B${r}`].fmt = { num: "date" };
    for (const c of ["H", "I", "J", "K", "L"]) if (sh.cells[`${c}${r}`]) sh.cells[`${c}${r}`].fmt = { ...PKR };
  }
  sh.widths = { 0: 90, 1: 96, 2: 100, 3: 92, 4: 170, 5: 110, 6: 60, 7: 96, 8: 104, 9: 90, 10: 96, 11: 96 };
  return sh;
}

/** Writes labels with empty, highlighted answer cells next to them. */
export function answerBlock(sh: Sheet, col: string, row: number, labels: string[], fmts: (Cell["fmt"] | undefined)[] = []) {
  const c = colIndex(col);
  sh.cells[addr(row - 2, c)] = { input: "Your answers", fmt: { bold: true, color: "#0f7a55" } };
  labels.forEach((l, i) => {
    sh.cells[addr(row - 1 + i, c)] = { input: l, fmt: { ...LABEL } };
    sh.cells[addr(row - 1 + i, c + 1)] = { input: "", fmt: { ...ANSWER, ...(fmts[i] ?? {}) } };
  });
  sh.widths = { ...(sh.widths ?? {}), [c]: 230, [c + 1]: 130 };
  sh.cols = Math.max(sh.cols, c + 4);
}

/**
 * Answer cell for exercises that use a filter. A filter hides whole rows (as in Excel), so an
 * answer cell beside the table would vanish when its row is filtered out. Row 1 (the header row)
 * is never hidden, so the label and answer cell go there.
 */
export function filterSafeAnswer(sh: Sheet, col: string, label: string, fmt?: Cell["fmt"]) {
  const c = colIndex(col);
  sh.cells[addr(0, c)] = { input: label, fmt: { ...LABEL } };
  sh.cells[addr(0, c + 1)] = { input: "", fmt: { ...ANSWER, ...(fmt ?? {}) } };
  sh.widths = { ...(sh.widths ?? {}), [c]: 260, [c + 1]: 130 };
  sh.cols = Math.max(sh.cols, c + 4);
}

export const wbOf = (...sheets: Sheet[]): Workbook => ({ sheets, charts: [] });

// ---------------------------------------------------------------- structural checks
export function checkChart(wb: Workbook, o: { types: ChartType[]; sourceSheet: string; mustInclude: string; wrongTypeHelp: Bi }): TaskResult {
  const need = parseRange(o.mustInclude)!;
  const charts = wb.charts.filter((c) => c.sourceSheet.toLowerCase() === o.sourceSheet.toLowerCase());
  if (!charts.length) return fail("chart", H(`No chart yet. Select the data on ${o.sourceSheet} and click Insert chart.`, `Abhi koi chart nahi. ${o.sourceSheet} par data select karke Insert chart dabayein.`));
  const covering = charts.filter((c) => {
    const g = parseRange(c.source);
    return g && g.r1 <= need.r1 && g.r2 >= need.r2 && g.c1 <= need.c1 && g.c2 >= need.c2;
  });
  if (!covering.length) return fail("chart", H(`Your chart doesn't include all of ${o.mustInclude}. Select the full range before inserting the chart.`, `Aap ke chart mein poora ${o.mustInclude} shamil nahi. Chart se pehle poori range select karein.`));
  const good = covering.find((c) => o.types.includes(c.type));
  if (!good) return { ...fail("chart", o.wrongTypeHelp), score: 0.5 };
  if (!good.title.trim() || /^chart\s*\d*$/i.test(good.title.trim())) return { ...fail("chart", H("Good chart. Now give it a clear title that says what it shows.", "Acha chart hai. Ab ise wazeh title dein jo bataye yeh kya dikhata hai.")), score: 0.8 };
  return pass(H("Good chart choice, with a clear title.", "Chart ka sahi intikhab, wazeh title ke saath."));
}

/** Data rows (as display strings) of a table, to compare before and after sort/clean. */
export function rowsOf(wb: Workbook, sheet: string, range: string): string[][] {
  const si = sheetIdx(wb, sheet);
  const g = parseRange(range);
  if (si < 0 || !g) return [];
  const calc = new Calc(wb);
  const out: string[][] = [];
  for (let r = g.r1; r <= g.r2; r++) {
    const row: string[] = [];
    for (let c = g.c1; c <= g.c2; c++) row.push(display(calc.value(si, r, c)));
    if (row.some((x) => x !== "")) out.push(row);
  }
  return out;
}

export function sameRows(a: string[][], b: string[][]) {
  const k = (rows: string[][]) => rows.map((r) => r.join("\u0001")).sort().join("\u0002");
  return k(a) === k(b);
}

export function checkSorted(wb: Workbook, original: Workbook, sheet: string, range: string, colOffset: number, desc: boolean, label: Bi): TaskResult {
  const now = rowsOf(wb, sheet, range);
  const before = rowsOf(original, sheet, range);
  if (!sameRows(now, before)) return fail("structure", H("Some rows were changed or split while sorting. Undo, select the whole table (all columns), then sort.", "Sort karte waqt kuch rows badal gayin ya toot gayin. Undo karein, poori table (tamam columns) select karein, phir sort karein."));
  const si = sheetIdx(wb, sheet);
  const g = parseRange(range)!;
  const calc = new Calc(wb);
  const vals: Scalar[] = [];
  for (let r = g.r1; r <= g.r2; r++) vals.push(calc.value(si, r, g.c1 + colOffset));
  for (let i = 1; i < vals.length; i++) {
    const a = vals[i - 1];
    const b = vals[i];
    if (a === null || b === null) continue;
    const d = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
    if ((desc && d < 0) || (!desc && d > 0)) return fail("structure", { en: `Not sorted yet: ${label.en}.`, ur: `Abhi sort nahi hua: ${label.ur}.` });
  }
  return pass(H("Sorted correctly, and every row stayed together.", "Sahi sort hua, aur har row saath rahi."));
}

export function checkFilter(wb: Workbook, sheet: string, col: number, values: string[]): TaskResult {
  const sh = wb.sheets[sheetIdx(wb, sheet)];
  const f = sh?.filter;
  if (!f) return fail("structure", H("No filter yet. Click inside the table and press Filter.", "Abhi filter nahi. Table ke andar click karke Filter dabayein."));
  const rule = f.cols[col];
  if (!rule?.values) return fail("structure", H("The filter is on, but not on the right column yet.", "Filter laga hai, magar abhi sahi column par nahi."));
  const ok = rule.values.length === values.length && values.every((v) => rule.values!.includes(v));
  return ok ? pass(H("Filter set correctly.", "Filter sahi laga.")) : fail("structure", H(`The filter should show only: ${values.join(", ")}.`, `Filter sirf yeh dikhaye: ${values.join(", ")}.`));
}

export function checkFormat(wb: Workbook, sheet: string, range: string, num: string, help: Bi): TaskResult {
  const sh = wb.sheets[sheetIdx(wb, sheet)];
  const g = parseRange(range)!;
  let n = 0;
  let ok = 0;
  for (let r = g.r1; r <= g.r2; r++)
    for (let c = g.c1; c <= g.c2; c++) {
      n++;
      if (sh?.cells[addr(r, c)]?.fmt?.num === num) ok++;
    }
  return ok === n ? pass(H("Formatted correctly.", "Sahi format hua.")) : { ...fail("format", help), score: ok / n / 2 };
}

export function distinct(xs: Scalar[]): string[] {
  return Array.from(new Set(xs.filter((x) => x !== null).map((x) => String(x))));
}

export { rawColumn };

/** Data rows of a sheet (values), from row 2 down, skipping rows whose first cell is empty. */
export function tableRows(wb: Workbook, sheet: string, ncols: number, maxRow = 300): { row: number; v: Scalar[] }[] {
  const si = sheetIdx(wb, sheet);
  if (si < 0) return [];
  const calc = new Calc(wb);
  const sh = wb.sheets[si];
  const out: { row: number; v: Scalar[] }[] = [];
  for (let r = 1; r < Math.min(sh.rows, maxRow); r++) {
    const v: Scalar[] = [];
    for (let c = 0; c < ncols; c++) v.push(calc.value(si, r, c));
    if (v[0] !== null && v[0] !== "") out.push({ row: r + 1, v });
  }
  return out;
}

/** Excel's PROPER(TRIM(x)) for answer keys. */
export const properTrim = (s: string) => s.trim().replace(/ {2,}/g, " ").toLowerCase().replace(/(^|[^a-z])([a-z])/g, (_: string, a: string, b: string) => a + b.toUpperCase());

/**
 * Checks a summary table (pivot or SUMIFS) anywhere except the source sheet: each label must
 * have the right value next to it, calculated by a formula that still works on changed data.
 */
export function checkSummary(wb: Workbook, o: { exclude: string; labels: string[]; expect: (w: Workbook, label: string) => number; sources: { sheet: string; range: string }[]; what: Bi }): TaskResult {
  const hits = (w: Workbook, label: string) => w.sheets.filter((s) => s.name.toLowerCase() !== o.exclude.toLowerCase()).flatMap((s) => valuesRightOf(w, s.name, label));
  let good = 0;
  for (const l of o.labels) {
    const hs = hits(wb, l);
    const part = { score: good / o.labels.length / 2 };
    if (!hs.length) return { ...fail("structure", H(`Your summary doesn't have a row for "${l}" yet. ${o.what.en}`, `Aap ke summary mein abhi "${l}" ki row nahi. ${o.what.ur}`)), ...part };
    const want = o.expect(wb, l);
    const right = hs.filter((h) => close(h.value, want, 0.5));
    if (!right.length) return { ...fail("wrong_value", H(`${l}: your summary shows ${show(hs[0].value)}. Check the field you're adding and the condition.`, `${l}: aap ka summary ${show(hs[0].value)} dikhata hai. Jama karne wala field aur shart check karein.`), { got: show(hs[0].value), want: show(want) }), ...part };
    if (!right.some((h) => h.input.startsWith("="))) return { ...fail("not_formula", H(`The value for ${l} is typed in. Use a PivotTable summary or SUMIFS so it updates with the data.`, `${l} ki value type ki gayi hai. PivotTable summary ya SUMIFS use karein taake data ke saath update ho.`)), ...part };
    good++;
  }
  const alt = perturb(wb, o.sources, "summary");
  for (const l of o.labels) {
    if (!hits(alt, l).some((h) => close(h.value, o.expect(alt, l), 0.5))) return { ...fail("wrong_reference", H(`The ${l} figure matches now but doesn't follow the data when it changes. Check the formula's ranges.`, `${l} ka figure abhi milta hai magar data badalne par saath nahi chalta. Formula ki ranges check karein.`)), score: 0.5 };
  }
  return pass(H("Summary is correct and live.", "Summary sahi hai aur live hai."));
}

/** A chart (on any sheet) whose labels are these groups and whose first series matches the expected values. */
export function checkChartOf(wb: Workbook, o: { types: ChartType[]; labels: string[]; expect: (w: Workbook, label: string) => number; what: Bi; wrongType: Bi }): TaskResult {
  const calc = new Calc(wb);
  let typeMiss = false;
  for (const ch of wb.charts) {
    const d = chartData(calc, ch);
    const s = d.series[0];
    if (!s || d.labels.length < o.labels.length) continue;
    const ok = o.labels.every((l) => {
      const i = d.labels.findIndex((x) => x.trim().toLowerCase() === l.toLowerCase());
      return i >= 0 && Math.abs(s.values[i] - o.expect(wb, l)) <= Math.max(1, Math.abs(o.expect(wb, l)) * 1e-6);
    });
    if (!ok) continue;
    if (!o.types.includes(ch.type)) {
      typeMiss = true;
      continue;
    }
    if (!ch.title.trim() || /^chart\s*\d*$/i.test(ch.title.trim())) return { ...fail("chart", H("Right data and type. Add a clear title.", "Data aur type sahi. Wazeh title dein.")), score: 0.8 };
    return pass(H("Chart shows the right data, in a suitable type, with a title.", "Chart sahi data, munasib type aur title ke saath."));
  }
  if (typeMiss) return { ...fail("chart", o.wrongType), score: 0.5 };
  return fail("chart", o.what);
}
