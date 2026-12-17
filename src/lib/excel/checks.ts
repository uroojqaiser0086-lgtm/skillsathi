// Deterministic checking for the Excel Analytics Lab.
// Rules: a formula task needs a real formula, the functions the task teaches, and the right
// value. Then the checker changes the source numbers and recalculates: a typed-in number, or a
// formula pointing at the wrong cells, stops matching. So a hardcoded answer is never accepted.
import type { Bi } from "@content/types";
import { hash32, rng } from "@/lib/lab/random";
import { Calc, addr, display, functionsUsed, isErr, parseAddr, parseLiteral, parseRange, refsUsed, type Scalar, type Workbook } from "./engine";

export type MistakeCode =
  | "empty"
  | "not_formula"
  | "formula_error"
  | "missing_function"
  | "wrong_value"
  | "hardcoded"
  | "wrong_reference"
  | "absolute_reference"
  | "data_changed"
  | "structure"
  | "chart"
  | "format";

export type TaskResult = { ok: boolean; score: number; code?: MistakeCode; msg: Bi; got?: string; want?: string };
export type Ok = TaskResult;

const bi = (en: string, ur: string): Bi => ({ en, ur });
export const pass = (msg = bi("Correct.", "Sahi.")): TaskResult => ({ ok: true, score: 1, msg });
export const fail = (code: MistakeCode, msg: Bi, extra: Partial<TaskResult> = {}): TaskResult => ({ ok: false, score: 0, code, msg, ...extra });

export function sheetIdx(wb: Workbook, name: string) {
  return wb.sheets.findIndex((s) => s.name.toLowerCase() === name.toLowerCase());
}
export function cellInput(wb: Workbook, sheet: string, a: string): string {
  const si = sheetIdx(wb, sheet);
  return si < 0 ? "" : (wb.sheets[si].cells[a.toUpperCase()]?.input ?? "").trim();
}
export function cellValue(wb: Workbook, sheet: string, a: string, calc = new Calc(wb)): Scalar {
  const si = sheetIdx(wb, sheet);
  const p = parseAddr(a);
  if (si < 0 || !p) return null;
  return calc.value(si, p.r, p.c);
}
/** Raw input values in a range (numbers parsed), ignoring formulas' results. For answer keys. */
export function rawColumn(wb: Workbook, sheet: string, range: string): Scalar[] {
  const si = sheetIdx(wb, sheet);
  const g = parseRange(range);
  if (si < 0 || !g) return [];
  const calc = new Calc(wb);
  const out: Scalar[] = [];
  for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) out.push(calc.value(si, r, c));
  return out;
}
export const nums = (xs: Scalar[]) => xs.filter((x): x is number => typeof x === "number");
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function close(a: Scalar, b: Scalar, tol = 0.005): boolean {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= Math.max(tol, Math.abs(b) * 1e-6);
  if (typeof a === "string" && typeof b === "string") return a.trim().toLowerCase() === b.trim().toLowerCase();
  if (typeof a === "boolean" || typeof b === "boolean") return a === b;
  return a === b;
}
export const show = (v: Scalar) => (v === null ? "(blank)" : display(v, typeof v === "number" && Math.abs(v) >= 1000 ? { num: "number", dp: Number.isInteger(v) ? 0 : 2 } : undefined));

/**
 * Perturb numeric source data: multiplies every typed number in the ranges by a different
 * factor. Formulas are left alone, so they recalculate; typed answers don't.
 */
export function perturb(wb: Workbook, ranges: { sheet: string; range: string }[], salt = "p"): Workbook {
  const next = rng(hash32(salt));
  const sheets = wb.sheets.map((s) => ({ ...s, cells: { ...s.cells } }));
  for (const { sheet, range } of ranges) {
    const si = sheets.findIndex((s) => s.name.toLowerCase() === sheet.toLowerCase());
    const g = parseRange(range);
    if (si < 0 || !g) continue;
    for (let r = g.r1; r <= g.r2; r++)
      for (let c = g.c1; c <= g.c2; c++) {
        const k = addr(r, c);
        const cell = sheets[si].cells[k];
        if (!cell || cell.input.startsWith("=")) continue;
        const v = parseLiteral(cell.input).value;
        if (typeof v !== "number" || cell.fmt?.num === "date") continue;
        const f = 1.13 + next() * 0.41;
        const nv = Math.abs(v) < 1 ? Math.round(v * f * 1000) / 1000 : Math.round(v * f);
        sheets[si].cells[k] = { ...cell, input: String(nv === v ? v + 1 : nv) };
      }
  }
  return { ...wb, sheets };
}

export type FormulaSpec = {
  sheet: string;
  cell: string;
  /** every one of these functions must appear */
  fns?: string[];
  /** at least one function from each group must appear, e.g. [["VLOOKUP","XLOOKUP","INDEX"]] */
  anyOf?: string[][];
  /** expected value computed from the workbook's own data (never from the learner's cell) */
  expect: (wb: Workbook, calc: Calc) => Scalar;
  /** source data to perturb for the hardcoding test */
  sources: { sheet: string; range: string }[];
  /** cells that must be referenced with $ (absolute), e.g. a tax-rate cell */
  absolute?: { sheet?: string; cell: string }[];
  tol?: number;
  allowText?: boolean;
  /**
   * Cells this formula builds on that are marked by their own tasks (e.g. F4 = F2/F3 builds on F2
   * and F3). For this check they are set to their correct value for the data, so a mistake in F3
   * (such as a typed number) is reported on F3 only and never fails a correct F4.
   */
  inputs?: { cell: string; value: (wb: Workbook) => number }[];
};

/** A copy of the workbook with each input cell holding its correct value for that workbook's data. */
function withInputs(wb: Workbook, sheet: string, inputs: FormulaSpec["inputs"]): Workbook {
  if (!inputs?.length) return wb;
  const sheets = wb.sheets.map((sh) => (sh.name.toLowerCase() === sheet.toLowerCase() ? { ...sh, cells: { ...sh.cells } } : sh));
  const sh = sheets.find((x) => x.name.toLowerCase() === sheet.toLowerCase());
  if (!sh) return wb;
  for (const i of inputs) sh.cells[i.cell] = { ...(sh.cells[i.cell] ?? {}), input: String(i.value(wb)) };
  return { ...wb, sheets };
}

export function checkFormula(learnerWb: Workbook, s: FormulaSpec): TaskResult {
  const wb = withInputs(learnerWb, s.sheet, s.inputs);
  const input = cellInput(wb, s.sheet, s.cell);
  if (!input) return fail("empty", bi(`${s.cell} is empty. Type a formula there, starting with =.`, `${s.cell} khaali hai. Wahan = se shuru karke formula likhein.`));
  if (!input.startsWith("=")) return fail("not_formula", bi(`${s.cell} has a typed value. This task needs a formula that calculates it, so it still works when the data changes.`, `${s.cell} mein value type ki gayi hai. Is task mein formula chahiye jo khud calculate kare, taake data badalne par bhi sahi rahe.`));
  const calc = new Calc(wb);
  const err = calc.parseError(input);
  if (err) return fail("formula_error", bi(`Excel can't read this formula: ${err}`, `Excel yeh formula nahi parh sakta: ${err}`));
  const used = functionsUsed(input);
  const missing = (s.fns ?? []).filter((f) => !used.includes(f));
  const missingGroup = (s.anyOf ?? []).find((g) => !g.some((f) => used.includes(f)));
  if (missing.length || missingGroup) {
    const need = missing.length ? missing.join(", ") : missingGroup!.join(" or ");
    return fail("missing_function", bi(`This task practises ${need}. Use it in your formula.`, `Yeh task ${need} ki practice hai. Apne formula mein ise use karein.`));
  }
  const got = cellValue(wb, s.sheet, s.cell, calc);
  const want = s.expect(wb, calc);
  if (isErr(got)) return fail("formula_error", bi(`The formula gives ${got.error}. ${errorHelp(got.error).en}`, `Formula ${got.error} de raha hai. ${errorHelp(got.error).ur}`), { got: got.error, want: show(want) });
  if (!close(got, want, s.tol)) return fail("wrong_value", bi(`Your formula gives ${show(got)}, but the answer is different. Check the range and the condition.`, `Aap ka formula ${show(got)} de raha hai, magar jawab mukhtalif hai. Range aur shart check karein.`), { got: show(got), want: show(want) });
  for (const a of s.absolute ?? []) {
    const p = parseAddr(a.cell)!;
    const hit = refsUsed(input).find((r) => (a.sheet ? r.sheet?.toLowerCase() === a.sheet.toLowerCase() : true) && r.g.r1 === p.r && r.g.c1 === p.c && r.g.r2 === p.r && r.g.c2 === p.c);
    if (!hit || !hit.abs[0] || !hit.abs[1]) return fail("absolute_reference", bi(`Right answer, but lock ${a.cell} with dollar signs ($${a.cell.replace(/(\d)/, "$$$1")}) so it doesn't move when the formula is copied.`, `Jawab sahi hai, magar ${a.cell} ko dollar signs se lock karein taake copy karne par yeh na hile.`), { got: show(got) });
  }
  // hardcoding / wrong-reference test
  const alt = withInputs(perturb(wb, s.sources, `${s.sheet}!${s.cell}`), s.sheet, s.inputs);
  const altCalc = new Calc(alt);
  const got2 = cellValue(alt, s.sheet, s.cell, altCalc);
  const want2 = s.expect(alt, altCalc);
  if (!close(got2, want2, s.tol)) {
    const literalHeavy = refsUsed(input).length === 0;
    return fail(literalHeavy ? "hardcoded" : "wrong_reference", literalHeavy ? bi("The value matches, but it is typed into the formula. Point the formula at the data cells so it updates when the data changes.", "Value milti hai, magar yeh formula mein type ki gayi hai. Formula ko data cells ki taraf point karein taake data badalne par update ho.") : bi("The value matches today, but the formula is pointing at some wrong or fixed cells. When we changed the data, it stopped matching. Check every reference.", "Aaj value milti hai, magar formula kuch ghalat ya fixed cells ki taraf point kar raha hai. Data badla to jawab ghalat ho gaya. Har reference check karein."), { got: show(got) });
  }
  return pass(bi(`Correct: ${show(got)}.`, `Sahi: ${show(got)}.`));
}

export function errorHelp(e: string): Bi {
  switch (e) {
    case "#DIV/0!":
      return bi("Something is divided by zero or a blank cell.", "Kisi cheez ko zero ya khaali cell se divide kiya gaya hai.");
    case "#N/A":
      return bi("A lookup didn't find the value. Check spelling, extra spaces, or use exact match (FALSE or 0).", "Lookup ko value nahi mili. Spelling, extra spaces check karein, ya exact match (FALSE ya 0) use karein.");
    case "#NAME?":
      return bi("A function name is misspelt, or text is missing its quotes.", "Function ka naam ghalat likha hai, ya text ke quotes missing hain.");
    case "#VALUE!":
      return bi("The formula mixes text with maths, or ranges have different sizes.", "Formula text ko maths ke saath mila raha hai, ya ranges ka size mukhtalif hai.");
    case "#REF!":
      return bi("A reference points outside the sheet or a column number is too big.", "Reference sheet se bahar ja raha hai ya column number bara hai.");
    case "#CIRC!":
      return bi("The formula refers to itself (a circular reference).", "Formula apne aap ko refer kar raha hai (circular reference).");
    case "#SPILL!":
      return bi("The formula returns many cells. In this lab, wrap it so it returns one value (for example SUM or INDEX).", "Formula kai cells deta hai. Is lab mein ise aisa banayein ke ek value de (jaise SUM ya INDEX).");
    default:
      return bi("", "");
  }
}

/** The source data must stay as generated (for tasks that only analyse it). */
export function checkUnchanged(wb: Workbook, original: Workbook, sheet: string, range: string): TaskResult | null {
  const a = rawColumn(wb, sheet, range);
  const b = rawColumn(original, sheet, range);
  for (let i = 0; i < b.length; i++) if (!close(a[i] ?? null, b[i])) return fail("data_changed", bi(`The original data in ${sheet}!${range} was changed. Press Reset or undo, and work in the answer cells.`, `${sheet}!${range} ka asal data badla gaya hai. Reset dabayein ya undo karein, aur answer cells mein kaam karein.`));
  return null;
}

/** Every place a label appears in a sheet, with the first value to its right. */
export function valuesRightOf(wb: Workbook, sheet: string, label: string, calc = new Calc(wb)): { value: Scalar; input: string; at: string }[] {
  const si = sheetIdx(wb, sheet);
  if (si < 0) return [];
  const sh = wb.sheets[si];
  const want = label.trim().toLowerCase();
  const out: { value: Scalar; input: string; at: string }[] = [];
  for (let r = 0; r < sh.rows; r++)
    for (let c = 0; c < sh.cols; c++) {
      const v = calc.value(si, r, c);
      if (typeof v === "string" && v.trim().toLowerCase() === want) {
        for (let k = c + 1; k < Math.min(sh.cols, c + 4); k++) {
          const x = calc.value(si, r, k);
          if (x !== null) {
            out.push({ value: x, input: sh.cells[addr(r, k)]?.input ?? "", at: `${sh.name}!${addr(r, k)}` });
            break;
          }
        }
      }
    }
  return out;
}

/** Finds a label in a sheet and returns the value in the cell to its right (for summaries and dashboards). */
export function valueRightOf(wb: Workbook, sheet: string, label: string, calc = new Calc(wb)): { value: Scalar; input: string; at: string } | null {
  const si = sheetIdx(wb, sheet);
  if (si < 0) return null;
  const sh = wb.sheets[si];
  const want = label.trim().toLowerCase();
  for (let r = 0; r < sh.rows; r++)
    for (let c = 0; c < sh.cols; c++) {
      const v = calc.value(si, r, c);
      if (typeof v === "string" && v.trim().toLowerCase() === want) {
        for (let k = c + 1; k < Math.min(sh.cols, c + 4); k++) {
          const x = calc.value(si, r, k);
          if (x !== null) return { value: x, input: sh.cells[addr(r, k)]?.input ?? "", at: addr(r, k) };
        }
      }
    }
  return null;
}

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
export { bi };

export type ColumnSpec = {
  sheet: string;
  col: string; // "D"
  r1: number; // first data row, 1-based
  r2: number; // last data row, 1-based
  fns?: string[];
  anyOf?: string[][];
  expectRow: (wb: Workbook, calc: Calc, row: number) => Scalar;
  sources: { sheet: string; range: string }[];
  absolute?: { sheet?: string; cell: string }[];
  tol?: number;
  /** cells each row builds on that other tasks mark (see FormulaSpec.inputs) */
  inputsRow?: (row: number) => NonNullable<FormulaSpec["inputs"]>;
};

/** A formula filled down a whole column: every row must be a formula with the right value. */
export function checkColumn(wb: Workbook, s: ColumnSpec): TaskResult {
  let done = 0;
  for (let r = s.r1; r <= s.r2; r++) {
    const a = `${s.col}${r}`;
    const res = checkFormula(wb, { sheet: s.sheet, cell: a, fns: s.fns, anyOf: s.anyOf, sources: s.sources, absolute: s.absolute, tol: s.tol, inputs: s.inputsRow?.(r), expect: (w, c) => s.expectRow(w, c, r) });
    if (!res.ok) {
      const total = s.r2 - s.r1 + 1;
      const partial = done / total;
      const where = bi(`Row ${r} (${a}): `, `Row ${r} (${a}): `);
      const msg = res.code === "empty" && done > 0 ? bi(`Rows ${s.r1}-${r - 1} are right, but ${a} is empty. Fill the formula down to row ${s.r2} (drag the fill handle or copy and paste).`, `Rows ${s.r1}-${r - 1} sahi hain, magar ${a} khaali hai. Formula ko row ${s.r2} tak neeche fill karein (fill handle drag karein ya copy paste).`) : { en: where.en + res.msg.en, ur: where.ur + res.msg.ur };
      return { ...res, score: Math.min(0.9, partial), msg };
    }
    done++;
  }
  return pass(bi(`All ${s.r2 - s.r1 + 1} rows are correct.`, `Tamam ${s.r2 - s.r1 + 1} rows sahi hain.`));
}
