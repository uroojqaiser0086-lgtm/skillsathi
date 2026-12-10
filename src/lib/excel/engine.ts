// SkillSathi spreadsheet formula engine.
// A real Excel-style engine written for the Excel Analytics Lab: it parses formulas into a
// syntax tree (never uses JavaScript eval), evaluates them with Excel's rules, supports
// cross-sheet references, ranges, whole columns, about 80 functions, and detects circular
// references. Runs the same in the browser and on the server, so the server can re-check work.

export type ErrCode = "#DIV/0!" | "#N/A" | "#NAME?" | "#VALUE!" | "#REF!" | "#NUM!" | "#CIRC!" | "#SPILL!";
export type Err = { error: ErrCode };
export type Scalar = number | string | boolean | null | Err;
export type Matrix = Scalar[][];
export type Value = Scalar | Matrix;

export const isErr = (v: unknown): v is Err => !!v && typeof v === "object" && !Array.isArray(v) && "error" in (v as object);
export const isMatrix = (v: Value): v is Matrix => Array.isArray(v);
const E = (error: ErrCode): Err => ({ error });

// ---------------------------------------------------------------- addresses
export function colName(c: number): string {
  let s = "";
  c += 1;
  while (c > 0) {
    const m = (c - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    c = Math.floor((c - 1) / 26);
  }
  return s;
}
export function colIndex(name: string): number {
  let n = 0;
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}
export const addr = (r: number, c: number) => `${colName(c)}${r + 1}`;
export function parseAddr(a: string): { r: number; c: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(a.trim());
  if (!m) return null;
  return { r: Number(m[2]) - 1, c: colIndex(m[1]) };
}
export type RangeRef = { r1: number; c1: number; r2: number; c2: number };
export function parseRange(a: string): RangeRef | null {
  const [x, y] = a.split(":");
  const p = parseAddr(x);
  const q = y ? parseAddr(y) : p;
  if (!p || !q) return null;
  return { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) };
}
export const rangeStr = (g: RangeRef) => (g.r1 === g.r2 && g.c1 === g.c2 ? addr(g.r1, g.c1) : `${addr(g.r1, g.c1)}:${addr(g.r2, g.c2)}`);

// ---------------------------------------------------------------- dates (Excel 1900 serials)
const EPOCH = Date.UTC(1899, 11, 30);
export const toSerial = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000);
export function fromSerial(n: number): { y: number; m: number; d: number; wd: number } {
  const t = new Date(EPOCH + Math.floor(n) * 86400000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay() };
}
export function validDate(y: number, m: number, d: number) {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
}
/** "2026-01-31", "31/01/2026", "31-Jan-2026", "31 Jan 2026". Invalid dates stay text. */
export function parseDateText(s: string): number | null {
  const t = s.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (m) return validDate(+m[1], +m[2], +m[3]) ? toSerial(+m[1], +m[2], +m[3]) : null;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (m) return validDate(+m[3], +m[2], +m[1]) ? toSerial(+m[3], +m[2], +m[1]) : null;
  m = /^(\d{1,2})[- ]([A-Za-z]{3})[a-z]*[- ](\d{4})$/.exec(t);
  if (m) {
    const mo = MONTHS.findIndex((x) => x.toLowerCase() === m![2].toLowerCase()) + 1;
    return mo && validDate(+m[3], mo, +m[1]) ? toSerial(+m[3], mo, +m[1]) : null;
  }
  return null;
}
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ---------------------------------------------------------------- literal input
export type Literal = { value: Scalar; hint?: "date" | "percent" };
export function parseLiteral(input: string): Literal {
  const s = input.trim();
  if (s === "") return { value: null };
  if (/^[-+]?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/.test(s) || /^[-+]?\.\d+$/.test(s)) return { value: Number(s.replace(/,/g, "")) };
  if (/^[-+]?\d+(\.\d+)?%$/.test(s)) return { value: Number(s.slice(0, -1)) / 100, hint: "percent" };
  if (/^(true|false)$/i.test(s)) return { value: s.toUpperCase() === "TRUE" };
  const d = parseDateText(s);
  if (d !== null) return { value: d, hint: "date" };
  return { value: input };
}

// ---------------------------------------------------------------- tokenizer and parser
type Tok = { t: "num" | "str" | "id" | "ref" | "op" | "lp" | "rp" | "comma" | "err" | "eof"; v: string; sheet?: string };
export type Node =
  | { k: "num"; v: number }
  | { k: "str"; v: string }
  | { k: "bool"; v: boolean }
  | { k: "err"; v: ErrCode }
  | { k: "ref"; sheet?: string; g: RangeRef; whole?: "col"; abs: [boolean, boolean, boolean, boolean] }
  | { k: "fn"; name: string; args: (Node | null)[] }
  | { k: "bin"; op: string; l: Node; r: Node }
  | { k: "neg"; e: Node }
  | { k: "pct"; e: Node };

export class FormulaError extends Error {}

const REF_RE = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?::(\$?)([A-Za-z]{1,3})(\$?)(\d+))?/;
const COL_RE = /^(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![\d(])/;

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"') {
      let s = "";
      i++;
      for (;;) {
        if (i >= src.length) throw new FormulaError("A text value is missing its closing quote.");
        if (src[i] === '"') {
          if (src[i + 1] === '"') {
            s += '"';
            i += 2;
            continue;
          }
          i++;
          break;
        }
        s += src[i++];
      }
      out.push({ t: "str", v: s });
      continue;
    }
    if (ch === "#") {
      const m = /^#(DIV\/0!|N\/A|NAME\?|VALUE!|REF!|NUM!)/i.exec(src.slice(i));
      if (!m) throw new FormulaError("Unknown error value.");
      out.push({ t: "err", v: m[0].toUpperCase() });
      i += m[0].length;
      continue;
    }
    // sheet prefix: 'Sheet name'!A1 or Sheet1!A1
    let sheet: string | undefined;
    if (ch === "'") {
      const j = src.indexOf("'!", i + 1);
      if (j < 0) throw new FormulaError("A sheet name in quotes is not closed.");
      sheet = src.slice(i + 1, j);
      i = j + 2;
    } else {
      const m = /^([A-Za-z_][A-Za-z0-9_.]*)!/.exec(src.slice(i));
      if (m) {
        sheet = m[1];
        i += m[0].length;
      }
    }
    const rest = src.slice(i);
    const col = COL_RE.exec(rest);
    if (col) {
      out.push({ t: "ref", v: col[0], sheet });
      i += col[0].length;
      continue;
    }
    const ref = REF_RE.exec(rest);
    if (ref && !/^[A-Za-z0-9_.(]/.test(rest.slice(ref[0].length))) {
      out.push({ t: "ref", v: ref[0], sheet });
      i += ref[0].length;
      continue;
    }
    if (sheet) throw new FormulaError(`After "${sheet}!" there should be a cell like A1.`);
    const num = /^(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(rest);
    if (num) {
      out.push({ t: "num", v: num[0] });
      i += num[0].length;
      continue;
    }
    const id = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest);
    if (id) {
      out.push({ t: "id", v: id[0] });
      i += id[0].length;
      continue;
    }
    const op = /^(<=|>=|<>|[-+*/^&=<>%])/.exec(rest);
    if (op) {
      out.push({ t: "op", v: op[0] });
      i += op[0].length;
      continue;
    }
    if (ch === "(") out.push({ t: "lp", v: ch });
    else if (ch === ")") out.push({ t: "rp", v: ch });
    else if (ch === "," || ch === ";") out.push({ t: "comma", v: "," });
    else throw new FormulaError(`Unexpected character "${ch}".`);
    i++;
  }
  out.push({ t: "eof", v: "" });
  return out;
}

const PREC: Record<string, number> = { "=": 1, "<>": 1, "<": 1, ">": 1, "<=": 1, ">=": 1, "&": 2, "+": 3, "-": 3, "*": 4, "/": 4, "^": 5 };

export function parseFormula(src: string): Node {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];
  function primary(): Node {
    const t = next();
    if (t.t === "num") return { k: "num", v: Number(t.v) };
    if (t.t === "str") return { k: "str", v: t.v };
    if (t.t === "err") return { k: "err", v: t.v as ErrCode };
    if (t.t === "op" && (t.v === "-" || t.v === "+")) {
      const e = unaryOperand();
      return t.v === "-" ? { k: "neg", e } : e;
    }
    if (t.t === "lp") {
      const e = expr(0);
      if (next().t !== "rp") throw new FormulaError("A bracket is not closed.");
      return e;
    }
    if (t.t === "ref") {
      const c = COL_RE.exec(t.v);
      if (c) {
        const a = colIndex(c[2]);
        const b = colIndex(c[4]);
        return { k: "ref", sheet: t.sheet, g: { r1: 0, c1: Math.min(a, b), r2: 1048575, c2: Math.max(a, b) }, whole: "col", abs: [!!c[1], true, !!c[3], true] };
      }
      const m = REF_RE.exec(t.v)!;
      const r1 = Number(m[4]) - 1;
      const c1 = colIndex(m[2]);
      const r2 = m[8] ? Number(m[8]) - 1 : r1;
      const c2 = m[6] ? colIndex(m[6]) : c1;
      return { k: "ref", sheet: t.sheet, g: { r1: Math.min(r1, r2), c1: Math.min(c1, c2), r2: Math.max(r1, r2), c2: Math.max(c1, c2) }, abs: [!!m[1], !!m[3], !!(m[5] ?? m[1]), !!(m[7] ?? m[3])] };
    }
    if (t.t === "id") {
      const up = t.v.toUpperCase();
      if (peek().t === "lp") {
        next();
        const args: (Node | null)[] = [];
        if (peek().t === "rp") {
          next();
          return { k: "fn", name: up, args };
        }
        for (;;) {
          if (peek().t === "comma" || peek().t === "rp") args.push(null);
          else args.push(expr(0));
          const s = next();
          if (s.t === "rp") break;
          if (s.t !== "comma") throw new FormulaError(`Expected "," or ")" in ${up}( ).`);
        }
        return { k: "fn", name: up, args };
      }
      if (up === "TRUE" || up === "FALSE") return { k: "bool", v: up === "TRUE" };
      throw new FormulaError(`"${t.v}" isn't a cell, a function or a value. Text must be in "quotes".`);
    }
    throw new FormulaError(t.t === "eof" ? "The formula ends too early." : `Unexpected "${t.v}".`);
  }
  function unaryOperand(): Node {
    let e = primary();
    while (peek().t === "op" && peek().v === "%") {
      next();
      e = { k: "pct", e };
    }
    return e;
  }
  function expr(min: number): Node {
    let l = unaryOperand();
    for (;;) {
      const t = peek();
      if (t.t !== "op" || !(t.v in PREC) || PREC[t.v] < min) break;
      next();
      const prec = PREC[t.v];
      const r = expr(t.v === "^" ? prec : prec + 1);
      l = { k: "bin", op: t.v, l, r };
    }
    return l;
  }
  const n = expr(0);
  if (peek().t !== "eof") throw new FormulaError(`Unexpected "${peek().v}" after the formula.`);
  return n;
}

/** Function names used in a formula (for checks like "use SUMIF"). */
export function functionsUsed(input: string): string[] {
  if (!input.trim().startsWith("=")) return [];
  try {
    const out = new Set<string>();
    const walk = (n: Node | null) => {
      if (!n) return;
      if (n.k === "fn") {
        out.add(n.name);
        n.args.forEach(walk);
      } else if (n.k === "bin") {
        walk(n.l);
        walk(n.r);
      } else if (n.k === "neg" || n.k === "pct") walk(n.e);
    };
    walk(parseFormula(input.trim().slice(1)));
    return [...out];
  } catch {
    return [];
  }
}

/** References in a formula, with their sheet (for checks like "refers to the tax-rate cell"). */
export function refsUsed(input: string): { sheet?: string; g: RangeRef; abs: [boolean, boolean, boolean, boolean] }[] {
  if (!input.trim().startsWith("=")) return [];
  try {
    const out: { sheet?: string; g: RangeRef; abs: [boolean, boolean, boolean, boolean] }[] = [];
    const walk = (n: Node | null) => {
      if (!n) return;
      if (n.k === "ref") out.push({ sheet: n.sheet, g: n.g, abs: n.abs });
      else if (n.k === "fn") n.args.forEach(walk);
      else if (n.k === "bin") {
        walk(n.l);
        walk(n.r);
      } else if (n.k === "neg" || n.k === "pct") walk(n.e);
    };
    walk(parseFormula(input.trim().slice(1)));
    return out;
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------- shifting references (copy, fill)
/** Moves relative references by (dr, dc), as Excel does when copying a formula. */
export function shiftFormula(input: string, dr: number, dc: number): string {
  if (!input.startsWith("=")) return input;
  let out = "";
  let i = 0;
  const s = input;
  while (i < s.length) {
    if (s[i] === '"') {
      const j = s.indexOf('"', i + 1);
      const end = j < 0 ? s.length : j + 1;
      out += s.slice(i, end);
      i = end;
      continue;
    }
    if (s[i] === "'") {
      const j = s.indexOf("'!", i + 1);
      if (j > 0) {
        out += s.slice(i, j + 2);
        i = j + 2;
        continue;
      }
    }
    const prev = i > 0 ? s[i - 1] : "";
    if (!/[A-Za-z0-9_.]/.test(prev)) {
      const rest = s.slice(i);
      const sheetM = /^[A-Za-z_][A-Za-z0-9_.]*!/.exec(rest);
      if (sheetM) {
        out += sheetM[0];
        i += sheetM[0].length;
        continue;
      }
      const col = COL_RE.exec(rest);
      if (col) {
        const a = col[1] ? col[2] : colName(Math.max(0, colIndex(col[2]) + dc));
        const b = col[3] ? col[4] : colName(Math.max(0, colIndex(col[4]) + dc));
        out += `${col[1]}${a}:${col[3]}${b}`;
        i += col[0].length;
        continue;
      }
      const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)/.exec(rest);
      if (m && !/^[A-Za-z0-9_.(]/.test(rest.slice(m[0].length))) {
        const c = m[1] ? colIndex(m[2]) : colIndex(m[2]) + dc;
        const r = m[3] ? Number(m[4]) - 1 : Number(m[4]) - 1 + dr;
        if (c < 0 || r < 0) out += "#REF!";
        else out += `${m[1]}${colName(c)}${m[3]}${r + 1}`;
        i += m[0].length;
        continue;
      }
    }
    out += s[i++];
  }
  return out;
}

// ---------------------------------------------------------------- workbook
export type NumFmt = "general" | "number" | "pkr" | "usd" | "percent" | "date" | "text";
export type CellFormat = { num?: NumFmt; dp?: number; bold?: boolean; italic?: boolean; align?: "left" | "center" | "right"; fill?: string; color?: string };
export type Cell = { input: string; fmt?: CellFormat };
export type CondRule = { id: string; range: string; type: "gt" | "lt" | "eq" | "between" | "text" | "dup" | "blank" | "top"; a?: string; b?: string; fill: string; color?: string };
export type FilterState = { range: string; cols: Record<number, { values?: string[]; text?: string }> };
export type Sheet = { name: string; cells: Record<string, Cell>; rows: number; cols: number; widths?: Record<number, number>; cf?: CondRule[]; filter?: FilterState | null; locked?: boolean };
export type ChartType = "column" | "bar" | "line" | "pie";
export type Chart = { id: string; sheet: string; type: ChartType; title: string; source: string; sourceSheet: string };
export type Workbook = { sheets: Sheet[]; charts: Chart[] };

export function sheetByName(wb: Workbook, name?: string, fallback = 0): Sheet | undefined {
  if (!name) return wb.sheets[fallback];
  return wb.sheets.find((s) => s.name.toLowerCase() === name.toLowerCase());
}

// ---------------------------------------------------------------- evaluation
type Ctx = { calc: Calc; sheet: number };

export class Calc {
  private cache = new Map<string, Scalar>();
  private stack = new Set<string>();
  private parsed = new Map<string, Node | FormulaError>();
  constructor(public wb: Workbook, public today = defaultToday()) {}

  invalidate() {
    this.cache.clear();
  }

  /** Final value of a cell (formulas evaluated). */
  value(sheetIdx: number, r: number, c: number): Scalar {
    const sh = this.wb.sheets[sheetIdx];
    if (!sh) return E("#REF!");
    const key = `${sheetIdx}:${r}:${c}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const cell = sh.cells[addr(r, c)];
    if (!cell || cell.input === "") return null;
    if (!cell.input.startsWith("=") || cell.input.length === 1) {
      const v = cell.fmt?.num === "text" ? cell.input : parseLiteral(cell.input).value;
      this.cache.set(key, v);
      return v;
    }
    if (this.stack.has(key)) return E("#CIRC!");
    this.stack.add(key);
    let v: Scalar;
    try {
      const node = this.node(cell.input);
      const out = evaluate(node, { calc: this, sheet: sheetIdx });
      v = isMatrix(out) ? (out.length === 1 && out[0].length === 1 ? out[0][0] : E("#SPILL!")) : out;
    } catch (e) {
      v = e instanceof FormulaError ? E("#NAME?") : E("#VALUE!");
    } finally {
      this.stack.delete(key);
    }
    this.cache.set(key, v);
    return v;
  }

  /** Why a formula fails to parse (for the formula bar and Sathi), or null. */
  parseError(input: string): string | null {
    if (!input.startsWith("=")) return null;
    const n = this.node(input, true);
    return n instanceof FormulaError ? n.message : null;
  }

  node(input: string): Node;
  node(input: string, soft: true): Node | FormulaError;
  node(input: string, soft?: true): Node | FormulaError {
    let n = this.parsed.get(input);
    if (!n) {
      try {
        n = parseFormula(input.slice(1));
      } catch (e) {
        n = e instanceof FormulaError ? e : new FormulaError(String(e));
      }
      this.parsed.set(input, n);
    }
    if (n instanceof FormulaError && !soft) throw n;
    return n;
  }

  sheetIndex(name: string | undefined, current: number): number {
    if (!name) return current;
    return this.wb.sheets.findIndex((s) => s.name.toLowerCase() === name.toLowerCase());
  }
}

function defaultToday() {
  const d = new Date();
  return toSerial(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function evaluate(n: Node, ctx: Ctx): Value {
  switch (n.k) {
    case "num":
      return n.v;
    case "str":
      return n.v;
    case "bool":
      return n.v;
    case "err":
      return E(n.v);
    case "ref": {
      const si = ctx.calc.sheetIndex(n.sheet, ctx.sheet);
      if (si < 0) return E("#REF!");
      const sh = ctx.calc.wb.sheets[si];
      const r2 = n.whole === "col" ? Math.max(0, sh.rows - 1) : n.g.r2;
      if (n.g.r1 === r2 && n.g.c1 === n.g.c2) return ctx.calc.value(si, n.g.r1, n.g.c1);
      const m: Matrix = [];
      for (let r = n.g.r1; r <= r2; r++) {
        const row: Scalar[] = [];
        for (let c = n.g.c1; c <= n.g.c2; c++) row.push(ctx.calc.value(si, r, c));
        m.push(row);
      }
      return m;
    }
    case "neg": {
      const v = evaluate(n.e, ctx);
      return map1(v, (x) => {
        const k = num(x);
        return isErr(k) ? k : -k;
      });
    }
    case "pct": {
      const v = evaluate(n.e, ctx);
      return map1(v, (x) => {
        const k = num(x);
        return isErr(k) ? k : k / 100;
      });
    }
    case "bin":
      return map2(evaluate(n.l, ctx), evaluate(n.r, ctx), (a, b) => binop(n.op, a, b));
    case "fn": {
      const f = FUNCS[n.name];
      if (!f) return E("#NAME?");
      return f(n.args, ctx);
    }
  }
}

function map1(v: Value, f: (x: Scalar) => Scalar): Value {
  return isMatrix(v) ? v.map((row) => row.map(f)) : f(v);
}
function map2(a: Value, b: Value, f: (x: Scalar, y: Scalar) => Scalar): Value {
  if (!isMatrix(a) && !isMatrix(b)) return f(a, b);
  const A = isMatrix(a) ? a : null;
  const B = isMatrix(b) ? b : null;
  const rows = Math.max(A?.length ?? 1, B?.length ?? 1);
  const cols = Math.max(A?.[0]?.length ?? 1, B?.[0]?.length ?? 1);
  const out: Matrix = [];
  for (let r = 0; r < rows; r++) {
    const row: Scalar[] = [];
    for (let c = 0; c < cols; c++) {
      const x = A ? (A[r]?.[c] ?? (A.length === 1 ? A[0][c] : A[r]?.[0]) ?? E("#N/A")) : (a as Scalar);
      const y = B ? (B[r]?.[c] ?? (B.length === 1 ? B[0][c] : B[r]?.[0]) ?? E("#N/A")) : (b as Scalar);
      row.push(f(x, y));
    }
    out.push(row);
  }
  return out;
}

function num(x: Scalar): number | Err {
  if (isErr(x)) return x;
  if (typeof x === "number") return x;
  if (typeof x === "boolean") return x ? 1 : 0;
  if (x === null || x === "") return 0;
  const lit = parseLiteral(x).value;
  return typeof lit === "number" ? lit : E("#VALUE!");
}
function str(x: Scalar): string | Err {
  if (isErr(x)) return x;
  if (x === null) return "";
  if (typeof x === "boolean") return x ? "TRUE" : "FALSE";
  if (typeof x === "number") return fmtGeneral(x);
  return x;
}
function bool(x: Scalar): boolean | Err {
  if (isErr(x)) return x;
  if (typeof x === "boolean") return x;
  if (typeof x === "number") return x !== 0;
  if (x === null) return false;
  const u = x.toUpperCase();
  if (u === "TRUE") return true;
  if (u === "FALSE") return false;
  return E("#VALUE!");
}

function cmp(a: Scalar, b: Scalar): number {
  // Excel ordering: numbers < text < booleans; text case-insensitive; blank equals 0 or "".
  const rank = (v: Scalar) => (typeof v === "number" ? 0 : typeof v === "string" ? 1 : typeof v === "boolean" ? 2 : -1);
  if (a === null) a = typeof b === "string" ? "" : typeof b === "boolean" ? false : 0;
  if (b === null) b = typeof a === "string" ? "" : typeof a === "boolean" ? false : 0;
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  if (typeof a === "number") return a - (b as number);
  if (typeof a === "string") {
    const x = a.toLowerCase();
    const y = (b as string).toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }
  return Number(a) - Number(b);
}

function binop(op: string, a: Scalar, b: Scalar): Scalar {
  if (isErr(a)) return a;
  if (isErr(b)) return b;
  switch (op) {
    case "&": {
      const x = str(a);
      const y = str(b);
      return isErr(x) ? x : isErr(y) ? y : x + y;
    }
    case "=":
      return cmp(a, b) === 0;
    case "<>":
      return cmp(a, b) !== 0;
    case "<":
      return cmp(a, b) < 0;
    case ">":
      return cmp(a, b) > 0;
    case "<=":
      return cmp(a, b) <= 0;
    case ">=":
      return cmp(a, b) >= 0;
  }
  const x = num(a);
  const y = num(b);
  if (isErr(x)) return x;
  if (isErr(y)) return y;
  switch (op) {
    case "+":
      return x + y;
    case "-":
      return x - y;
    case "*":
      return x * y;
    case "/":
      return y === 0 ? E("#DIV/0!") : x / y;
    case "^": {
      const v = Math.pow(x, y);
      return Number.isFinite(v) ? v : E("#NUM!");
    }
  }
  return E("#VALUE!");
}

// ---------------------------------------------------------------- function helpers
type Fn = (args: (Node | null)[], ctx: Ctx) => Value;
const ev = (n: Node | null, ctx: Ctx): Value => (n ? evaluate(n, ctx) : null);
const scalar = (v: Value): Scalar => (isMatrix(v) ? (v.length === 1 && v[0].length === 1 ? v[0][0] : E("#VALUE!")) : v);
const flat = (v: Value): Scalar[] => (isMatrix(v) ? v.flat() : [v]);
const asMatrix = (v: Value): Matrix => (isMatrix(v) ? v : [[v]]);

/** Numbers from arguments: from ranges only real numbers count; direct arguments are coerced. */
function numbers(args: (Node | null)[], ctx: Ctx): number[] | Err {
  const out: number[] = [];
  for (const a of args) {
    const v = ev(a, ctx);
    if (isMatrix(v)) {
      for (const x of v.flat()) {
        if (isErr(x)) return x;
        if (typeof x === "number") out.push(x);
      }
    } else {
      const k = num(v);
      if (isErr(k)) return k;
      out.push(k);
    }
  }
  return out;
}
function agg(f: (xs: number[]) => number | Err): Fn {
  return (args, ctx) => {
    const xs = numbers(args, ctx);
    return isErr(xs) ? xs : f(xs);
  };
}
function argNum(args: (Node | null)[], i: number, ctx: Ctx, dflt?: number): number | Err {
  if (!args[i]) return dflt !== undefined ? dflt : E("#VALUE!");
  return num(scalar(ev(args[i], ctx)));
}
function argStr(args: (Node | null)[], i: number, ctx: Ctx, dflt = ""): string | Err {
  if (!args[i]) return dflt;
  return str(scalar(ev(args[i], ctx)));
}

/** Criteria used by SUMIF, COUNTIF and friends: ">50", "<>Lahore", "Kar*", 10. */
function criterion(c: Scalar): (v: Scalar) => boolean {
  if (typeof c === "number" || typeof c === "boolean") return (v) => cmp(v, c) === 0 && v !== null;
  const s = c === null ? "" : isErr(c) ? "" : String(c);
  const m = /^(<=|>=|<>|<|>|=)?(.*)$/s.exec(s)!;
  const op = m[1] ?? "=";
  const raw = m[2];
  const lit = raw === "" ? null : parseLiteral(raw).value;
  if (typeof lit === "number" || typeof lit === "boolean") {
    return (v) => {
      if (typeof v !== "number" && typeof v !== "boolean") return op === "<>";
      const d = cmp(v, lit);
      return op === "=" ? d === 0 : op === "<>" ? d !== 0 : op === "<" ? d < 0 : op === ">" ? d > 0 : op === "<=" ? d <= 0 : d >= 0;
    };
  }
  if (raw === "") return (v) => (op === "<>" ? v !== null && v !== "" : v === null || v === "");
  const re = /[*?]/.test(raw) ? new RegExp("^" + raw.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/~\*/g, "\u0001").replace(/~\?/g, "\u0002").replace(/\*/g, ".*").replace(/\?/g, ".").replace(/\u0001/g, "\\*").replace(/\u0002/g, "\\?") + "$", "is") : null;
  const low = raw.toLowerCase();
  return (v) => {
    const t = v === null ? "" : typeof v === "string" ? v : null;
    if (op === "=" || op === "<>") {
      const hit = t !== null && (re ? re.test(t) : t.toLowerCase() === low);
      return op === "=" ? hit : !hit;
    }
    if (t === null) return false;
    const d = cmp(t, raw);
    return op === "<" ? d < 0 : op === ">" ? d > 0 : op === "<=" ? d <= 0 : d >= 0;
  };
}

/** Pairs of (range, criteria) → which positions match all of them. */
function matchMask(pairs: [Node | null, Node | null][], ctx: Ctx): boolean[] | Err {
  let mask: boolean[] | null = null;
  let size = -1;
  for (const [rn, cn] of pairs) {
    const range = flat(ev(rn, ctx));
    const c = scalar(ev(cn, ctx));
    if (size >= 0 && range.length !== size) return E("#VALUE!");
    size = range.length;
    const test = criterion(c);
    const m = range.map((v) => !isErr(v) && test(v));
    mask = mask ? mask.map((x, i) => x && m[i]) : m;
  }
  return mask ?? [];
}

function ifsFamily(kind: "sum" | "count" | "avg" | "max" | "min", hasTarget: boolean, single: boolean): Fn {
  return (args, ctx) => {
    let target: Scalar[] | null = null;
    let pairs: [Node | null, Node | null][];
    if (single) {
      // SUMIF(range, criteria, [sum_range]) / COUNTIF(range, criteria) / AVERAGEIF(range, criteria, [avg_range])
      pairs = [[args[0], args[1]]];
      if (hasTarget) target = flat(ev(args[2] ?? args[0], ctx));
    } else {
      const rest = hasTarget ? args.slice(1) : args;
      if (rest.length % 2) return E("#VALUE!");
      pairs = [];
      for (let i = 0; i < rest.length; i += 2) pairs.push([rest[i], rest[i + 1]]);
      if (hasTarget) target = flat(ev(args[0], ctx));
    }
    const mask = matchMask(pairs, ctx);
    if (isErr(mask)) return mask;
    if (target && target.length !== mask.length) return E("#VALUE!");
    if (kind === "count") return mask.filter(Boolean).length;
    const xs: number[] = [];
    mask.forEach((ok, i) => {
      const v = target![i];
      if (ok && typeof v === "number") xs.push(v);
    });
    const err = mask.findIndex((ok, i) => ok && isErr(target![i]));
    if (err >= 0) return target![err];
    if (kind === "sum") return xs.reduce((a, b) => a + b, 0);
    if (kind === "avg") return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : E("#DIV/0!");
    if (kind === "max") return xs.length ? Math.max(...xs) : 0;
    return xs.length ? Math.min(...xs) : 0;
  };
}

function lookupExact(arr: Scalar[], v: Scalar, wildcard = false): number {
  const test = wildcard && typeof v === "string" ? criterion(v) : null;
  return arr.findIndex((x) => (test ? test(x) : x !== null && cmp(x, v) === 0 && typeof x === typeof v) || (typeof x === "string" && typeof v === "string" && x.toLowerCase() === v.toLowerCase()));
}
function lookupApprox(arr: Scalar[], v: Scalar): number {
  let best = -1;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === null) continue;
    if (cmp(arr[i], v) <= 0) best = i;
    else break;
  }
  return best;
}

function round(x: number, d: number, mode: "half" | "up" | "down") {
  const f = Math.pow(10, d);
  const y = Math.abs(x) * f;
  const r = mode === "half" ? Math.round(y + 1e-9) : mode === "up" ? Math.ceil(y - 1e-9) : Math.floor(y + 1e-9);
  return (Math.sign(x) * r) / f;
}

function dateArg(args: (Node | null)[], i: number, ctx: Ctx): number | Err {
  const v = scalar(ev(args[i], ctx));
  if (typeof v === "string") {
    const d = parseDateText(v);
    return d === null ? E("#VALUE!") : d;
  }
  return num(v);
}

// ---------------------------------------------------------------- functions
export const FUNCS: Record<string, Fn> = {
  SUM: agg((xs) => xs.reduce((a, b) => a + b, 0)),
  AVERAGE: agg((xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : E("#DIV/0!"))),
  MIN: agg((xs) => (xs.length ? Math.min(...xs) : 0)),
  MAX: agg((xs) => (xs.length ? Math.max(...xs) : 0)),
  PRODUCT: agg((xs) => (xs.length ? xs.reduce((a, b) => a * b, 1) : 0)),
  MEDIAN: agg((xs) => {
    if (!xs.length) return E("#NUM!");
    const s = [...xs].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }),
  "STDEV.S": agg((xs) => {
    if (xs.length < 2) return E("#DIV/0!");
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
  }),
  COUNT: (args, ctx) => args.reduce((n, a) => n + flat(ev(a, ctx)).filter((x) => typeof x === "number").length, 0),
  COUNTA: (args, ctx) => args.reduce((n, a) => n + flat(ev(a, ctx)).filter((x) => x !== null && x !== "").length, 0),
  COUNTBLANK: (args, ctx) => flat(ev(args[0], ctx)).filter((x) => x === null || x === "").length,
  LARGE: (args, ctx) => {
    const xs = flat(ev(args[0], ctx)).filter((x): x is number => typeof x === "number").sort((a, b) => b - a);
    const k = argNum(args, 1, ctx);
    return isErr(k) ? k : k >= 1 && k <= xs.length ? xs[Math.floor(k) - 1] : E("#NUM!");
  },
  SMALL: (args, ctx) => {
    const xs = flat(ev(args[0], ctx)).filter((x): x is number => typeof x === "number").sort((a, b) => a - b);
    const k = argNum(args, 1, ctx);
    return isErr(k) ? k : k >= 1 && k <= xs.length ? xs[Math.floor(k) - 1] : E("#NUM!");
  },
  RANK: (args, ctx) => FUNCS["RANK.EQ"](args, ctx),
  "RANK.EQ": (args, ctx) => {
    const v = argNum(args, 0, ctx);
    if (isErr(v)) return v;
    const xs = flat(ev(args[1], ctx)).filter((x): x is number => typeof x === "number");
    const asc = argNum(args, 2, ctx, 0);
    if (isErr(asc)) return asc;
    if (!xs.includes(v)) return E("#N/A");
    return 1 + xs.filter((x) => (asc ? x < v : x > v)).length;
  },
  SUMPRODUCT: (args, ctx) => {
    const ms = args.map((a) => asMatrix(ev(a, ctx)).flat());
    const n = ms[0]?.length ?? 0;
    if (ms.some((m) => m.length !== n)) return E("#VALUE!");
    let s = 0;
    for (let i = 0; i < n; i++) {
      let p = 1;
      for (const m of ms) {
        const x = m[i];
        if (isErr(x)) return x;
        p *= typeof x === "number" ? x : typeof x === "boolean" ? Number(x) : 0;
      }
      s += p;
    }
    return s;
  },
  SUMIF: ifsFamily("sum", true, true),
  SUMIFS: ifsFamily("sum", true, false),
  COUNTIF: ifsFamily("count", false, true),
  COUNTIFS: ifsFamily("count", false, false),
  AVERAGEIF: ifsFamily("avg", true, true),
  AVERAGEIFS: ifsFamily("avg", true, false),
  MAXIFS: ifsFamily("max", true, false),
  MINIFS: ifsFamily("min", true, false),
  ROUND: (args, ctx) => {
    const x = argNum(args, 0, ctx);
    const d = argNum(args, 1, ctx, 0);
    return isErr(x) ? x : isErr(d) ? d : round(x, d, "half");
  },
  ROUNDUP: (args, ctx) => {
    const x = argNum(args, 0, ctx);
    const d = argNum(args, 1, ctx, 0);
    return isErr(x) ? x : isErr(d) ? d : round(x, d, "up");
  },
  ROUNDDOWN: (args, ctx) => {
    const x = argNum(args, 0, ctx);
    const d = argNum(args, 1, ctx, 0);
    return isErr(x) ? x : isErr(d) ? d : round(x, d, "down");
  },
  INT: (args, ctx) => {
    const x = argNum(args, 0, ctx);
    return isErr(x) ? x : Math.floor(x);
  },
  ABS: (args, ctx) => {
    const x = argNum(args, 0, ctx);
    return isErr(x) ? x : Math.abs(x);
  },
  MOD: (args, ctx) => {
    const x = argNum(args, 0, ctx);
    const y = argNum(args, 1, ctx);
    if (isErr(x)) return x;
    if (isErr(y)) return y;
    return y === 0 ? E("#DIV/0!") : x - y * Math.floor(x / y);
  },
  POWER: (args, ctx) => {
    const x = argNum(args, 0, ctx);
    const y = argNum(args, 1, ctx);
    return isErr(x) ? x : isErr(y) ? y : Math.pow(x, y);
  },
  SQRT: (args, ctx) => {
    const x = argNum(args, 0, ctx);
    return isErr(x) ? x : x < 0 ? E("#NUM!") : Math.sqrt(x);
  },
  IF: (args, ctx) => {
    const c = bool(scalar(ev(args[0], ctx)));
    if (isErr(c)) return c;
    return c ? (args[1] ? ev(args[1], ctx) : true) : args.length > 2 ? (args[2] ? ev(args[2], ctx) : 0) : false;
  },
  IFS: (args, ctx) => {
    for (let i = 0; i + 1 < args.length; i += 2) {
      const c = bool(scalar(ev(args[i], ctx)));
      if (isErr(c)) return c;
      if (c) return ev(args[i + 1], ctx);
    }
    return E("#N/A");
  },
  IFERROR: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    return isErr(v) ? scalar(ev(args[1], ctx)) : v;
  },
  IFNA: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    return isErr(v) && v.error === "#N/A" ? scalar(ev(args[1], ctx)) : v;
  },
  AND: (args, ctx) => {
    for (const a of args) for (const x of flat(ev(a, ctx))) {
      if (x === null || typeof x === "string") continue;
      const b = bool(x);
      if (isErr(b)) return b;
      if (!b) return false;
    }
    return true;
  },
  OR: (args, ctx) => {
    let any = false;
    for (const a of args) for (const x of flat(ev(a, ctx))) {
      if (x === null || typeof x === "string") continue;
      const b = bool(x);
      if (isErr(b)) return b;
      any = any || b;
    }
    return any;
  },
  NOT: (args, ctx) => {
    const b = bool(scalar(ev(args[0], ctx)));
    return isErr(b) ? b : !b;
  },
  CHOOSE: (args, ctx) => {
    const i = argNum(args, 0, ctx);
    if (isErr(i)) return i;
    return i >= 1 && i < args.length ? ev(args[Math.floor(i)], ctx) : E("#VALUE!");
  },
  ISBLANK: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    return v === null;
  },
  ISNUMBER: (args, ctx) => typeof scalar(ev(args[0], ctx)) === "number",
  ISTEXT: (args, ctx) => typeof scalar(ev(args[0], ctx)) === "string",
  ISERROR: (args, ctx) => isErr(scalar(ev(args[0], ctx))),
  ISNA: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    return isErr(v) && v.error === "#N/A";
  },
  VLOOKUP: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    if (isErr(v)) return v;
    const t = asMatrix(ev(args[1], ctx));
    const col = argNum(args, 2, ctx);
    if (isErr(col)) return col;
    if (col < 1 || col > (t[0]?.length ?? 0)) return E("#REF!");
    const approx = args[3] ? bool(scalar(ev(args[3], ctx))) : true;
    if (isErr(approx)) return approx;
    const first = t.map((r) => r[0]);
    const i = approx ? lookupApprox(first, v) : lookupExact(first, v, true);
    return i < 0 ? E("#N/A") : t[i][Math.floor(col) - 1];
  },
  HLOOKUP: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    if (isErr(v)) return v;
    const t = asMatrix(ev(args[1], ctx));
    const row = argNum(args, 2, ctx);
    if (isErr(row)) return row;
    if (row < 1 || row > t.length) return E("#REF!");
    const approx = args[3] ? bool(scalar(ev(args[3], ctx))) : true;
    if (isErr(approx)) return approx;
    const i = approx ? lookupApprox(t[0], v) : lookupExact(t[0], v, true);
    return i < 0 ? E("#N/A") : t[Math.floor(row) - 1][i];
  },
  XLOOKUP: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    if (isErr(v)) return v;
    const look = asMatrix(ev(args[1], ctx));
    const ret = asMatrix(ev(args[2], ctx));
    const vertical = look[0].length === 1;
    const arr = vertical ? look.map((r) => r[0]) : look[0];
    const mode = argNum(args, 4, ctx, 0);
    const search = argNum(args, 5, ctx, 1);
    if (isErr(mode) || isErr(search)) return E("#VALUE!");
    const order = search < 0 ? arr.map((_, i) => arr.length - 1 - i) : arr.map((_, i) => i);
    let idx = -1;
    if (mode === 2) idx = order.find((i) => criterion(v)(arr[i])) ?? -1;
    else {
      idx = order.find((i) => arr[i] !== null && cmp(arr[i], v) === 0) ?? -1;
      if (idx < 0 && (mode === -1 || mode === 1)) {
        let best = -1;
        for (const i of order) {
          if (arr[i] === null || typeof arr[i] !== typeof v) continue;
          const d = cmp(arr[i], v);
          if ((mode === -1 && d < 0 && (best < 0 || cmp(arr[i], arr[best]) > 0)) || (mode === 1 && d > 0 && (best < 0 || cmp(arr[i], arr[best]) < 0))) best = i;
        }
        idx = best;
      }
    }
    if (idx < 0) return args[3] ? ev(args[3], ctx) : E("#N/A");
    if (vertical) {
      if (ret.length !== arr.length) return E("#VALUE!");
      const row = ret[idx];
      return row.length === 1 ? row[0] : [row];
    }
    if (ret[0].length !== arr.length) return E("#VALUE!");
    const col = ret.map((r) => [r[idx]]);
    return col.length === 1 ? col[0][0] : col;
  },
  INDEX: (args, ctx) => {
    const t = asMatrix(ev(args[0], ctx));
    let r = argNum(args, 1, ctx, 0);
    let c = argNum(args, 2, ctx, 0);
    if (isErr(r)) return r;
    if (isErr(c)) return c;
    if (t.length === 1 && !args[2]) {
      c = r;
      r = 1;
    }
    if (t[0].length === 1 && !c) c = 1;
    if (r < 1 || c < 1 || r > t.length || c > t[0].length) return E("#REF!");
    return t[Math.floor(r) - 1][Math.floor(c) - 1];
  },
  MATCH: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    if (isErr(v)) return v;
    const arr = flat(ev(args[1], ctx));
    const type = argNum(args, 2, ctx, 1);
    if (isErr(type)) return type;
    let i = -1;
    if (type === 0) i = lookupExact(arr, v, true);
    else if (type > 0) i = lookupApprox(arr, v);
    else {
      for (let k = 0; k < arr.length; k++) if (arr[k] !== null && cmp(arr[k], v) >= 0) i = k;
    }
    return i < 0 ? E("#N/A") : i + 1;
  },
  XMATCH: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    if (isErr(v)) return v;
    const i = lookupExact(flat(ev(args[1], ctx)), v, false);
    return i < 0 ? E("#N/A") : i + 1;
  },
  LEN: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    return isErr(s) ? s : s.length;
  },
  LEFT: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    const n = argNum(args, 1, ctx, 1);
    return isErr(s) ? s : isErr(n) ? n : s.slice(0, Math.max(0, n));
  },
  RIGHT: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    const n = argNum(args, 1, ctx, 1);
    return isErr(s) ? s : isErr(n) ? n : n <= 0 ? "" : s.slice(-n);
  },
  MID: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    const a = argNum(args, 1, ctx);
    const n = argNum(args, 2, ctx);
    if (isErr(s)) return s;
    if (isErr(a) || isErr(n) || a < 1 || n < 0) return E("#VALUE!");
    return s.slice(a - 1, a - 1 + n);
  },
  UPPER: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    return isErr(s) ? s : s.toUpperCase();
  },
  LOWER: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    return isErr(s) ? s : s.toLowerCase();
  },
  PROPER: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    return isErr(s) ? s : s.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (_, a, b) => a + b.toUpperCase());
  },
  TRIM: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    return isErr(s) ? s : s.trim().replace(/ {2,}/g, " ");
  },
  CLEAN: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    return isErr(s) ? s : s.replace(/[\u0000-\u001f]/g, "");
  },
  SUBSTITUTE: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    const a = argStr(args, 1, ctx);
    const b = argStr(args, 2, ctx);
    if (isErr(s)) return s;
    if (isErr(a) || isErr(b)) return E("#VALUE!");
    return a === "" ? s : s.split(a).join(b);
  },
  FIND: (args, ctx) => {
    const a = argStr(args, 0, ctx);
    const s = argStr(args, 1, ctx);
    const st = argNum(args, 2, ctx, 1);
    if (isErr(a) || isErr(s) || isErr(st)) return E("#VALUE!");
    const i = s.indexOf(a, st - 1);
    return i < 0 ? E("#VALUE!") : i + 1;
  },
  SEARCH: (args, ctx) => {
    const a = argStr(args, 0, ctx);
    const s = argStr(args, 1, ctx);
    const st = argNum(args, 2, ctx, 1);
    if (isErr(a) || isErr(s) || isErr(st)) return E("#VALUE!");
    const i = s.toLowerCase().indexOf(a.toLowerCase(), st - 1);
    return i < 0 ? E("#VALUE!") : i + 1;
  },
  CONCAT: (args, ctx) => {
    let out = "";
    for (const a of args)
      for (const x of flat(ev(a, ctx))) {
        const s = str(x);
        if (isErr(s)) return s;
        out += s;
      }
    return out;
  },
  CONCATENATE: (args, ctx) => FUNCS.CONCAT(args, ctx),
  TEXTJOIN: (args, ctx) => {
    const d = argStr(args, 0, ctx);
    const skip = bool(scalar(ev(args[1], ctx)));
    if (isErr(d) || isErr(skip)) return E("#VALUE!");
    const parts: string[] = [];
    for (const a of args.slice(2))
      for (const x of flat(ev(a, ctx))) {
        const s = str(x);
        if (isErr(s)) return s;
        if (!(skip && s === "")) parts.push(s);
      }
    return parts.join(d);
  },
  EXACT: (args, ctx) => {
    const a = argStr(args, 0, ctx);
    const b = argStr(args, 1, ctx);
    return isErr(a) ? a : isErr(b) ? b : a === b;
  },
  REPT: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    const n = argNum(args, 1, ctx);
    return isErr(s) ? s : isErr(n) ? n : n < 0 || n > 200 ? E("#VALUE!") : s.repeat(n);
  },
  VALUE: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    if (typeof v === "number") return v;
    const k = typeof v === "string" ? parseLiteral(v).value : null;
    return typeof k === "number" ? k : E("#VALUE!");
  },
  TEXT: (args, ctx) => {
    const v = scalar(ev(args[0], ctx));
    const f = argStr(args, 1, ctx);
    if (isErr(v)) return v;
    if (isErr(f)) return f;
    const n = typeof v === "number" ? v : typeof v === "string" ? (parseLiteral(v).value as Scalar) : num(v);
    if (typeof n !== "number") return str(v);
    return textFormat(n, f);
  },
  DATE: (args, ctx) => {
    const y = argNum(args, 0, ctx);
    const m = argNum(args, 1, ctx);
    const d = argNum(args, 2, ctx);
    if (isErr(y) || isErr(m) || isErr(d)) return E("#VALUE!");
    return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000);
  },
  DATEVALUE: (args, ctx) => {
    const s = argStr(args, 0, ctx);
    if (isErr(s)) return s;
    const d = parseDateText(s);
    return d === null ? E("#VALUE!") : d;
  },
  TODAY: (_a, ctx) => ctx.calc.today,
  YEAR: (args, ctx) => {
    const d = dateArg(args, 0, ctx);
    return isErr(d) ? d : fromSerial(d).y;
  },
  MONTH: (args, ctx) => {
    const d = dateArg(args, 0, ctx);
    return isErr(d) ? d : fromSerial(d).m;
  },
  DAY: (args, ctx) => {
    const d = dateArg(args, 0, ctx);
    return isErr(d) ? d : fromSerial(d).d;
  },
  WEEKDAY: (args, ctx) => {
    const d = dateArg(args, 0, ctx);
    const t = argNum(args, 1, ctx, 1);
    if (isErr(d) || isErr(t)) return E("#VALUE!");
    const wd = fromSerial(d).wd; // 0 = Sunday
    return t === 2 ? ((wd + 6) % 7) + 1 : t === 3 ? (wd + 6) % 7 : wd + 1;
  },
  EOMONTH: (args, ctx) => {
    const d = dateArg(args, 0, ctx);
    const k = argNum(args, 1, ctx, 0);
    if (isErr(d) || isErr(k)) return E("#VALUE!");
    const { y, m } = fromSerial(d);
    return Math.round((Date.UTC(y, m + k, 0) - EPOCH) / 86400000);
  },
  EDATE: (args, ctx) => {
    const d = dateArg(args, 0, ctx);
    const k = argNum(args, 1, ctx, 0);
    if (isErr(d) || isErr(k)) return E("#VALUE!");
    const { y, m, d: dd } = fromSerial(d);
    const last = new Date(Date.UTC(y, m - 1 + k + 1, 0)).getUTCDate();
    return Math.round((Date.UTC(y, m - 1 + k, Math.min(dd, last)) - EPOCH) / 86400000);
  },
  DAYS: (args, ctx) => {
    const a = dateArg(args, 0, ctx);
    const b = dateArg(args, 1, ctx);
    return isErr(a) ? a : isErr(b) ? b : Math.floor(a) - Math.floor(b);
  },
  DATEDIF: (args, ctx) => {
    const a = dateArg(args, 0, ctx);
    const b = dateArg(args, 1, ctx);
    const u = argStr(args, 2, ctx);
    if (isErr(a) || isErr(b) || isErr(u)) return E("#VALUE!");
    if (b < a) return E("#NUM!");
    const x = fromSerial(a);
    const y = fromSerial(b);
    const unit = u.toUpperCase();
    if (unit === "D") return Math.floor(b) - Math.floor(a);
    let months = (y.y - x.y) * 12 + (y.m - x.m);
    if (y.d < x.d) months -= 1;
    if (unit === "M") return months;
    if (unit === "Y") return Math.floor(months / 12);
    return E("#NUM!");
  },
  NETWORKDAYS: (args, ctx) => {
    const a = dateArg(args, 0, ctx);
    const b = dateArg(args, 1, ctx);
    if (isErr(a) || isErr(b)) return E("#VALUE!");
    const [s, e] = a <= b ? [a, b] : [b, a];
    let n = 0;
    for (let d = Math.floor(s); d <= Math.floor(e) && n < 100000; d++) {
      const wd = fromSerial(d).wd;
      if (wd !== 0 && wd !== 6) n++;
    }
    return a <= b ? n : -n;
  },
};

export const SUPPORTED_FUNCTIONS = Object.keys(FUNCS).sort();

// ---------------------------------------------------------------- display formats
export function fmtGeneral(n: number): string {
  if (!Number.isFinite(n)) return "#NUM!";
  if (Number.isInteger(n)) return String(n);
  const a = Math.abs(n);
  if (a !== 0 && (a < 1e-6 || a >= 1e11)) return n.toExponential(4).replace("e+", "E+").replace("e-", "E-");
  return String(Number(n.toPrecision(10)));
}
function group(n: number, dp: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}
export function formatDate(n: number, pattern = "dd-mmm-yyyy"): string {
  const { y, m, d, wd } = fromSerial(n);
  return pattern
    .replace(/yyyy/g, String(y))
    .replace(/yy/g, String(y).slice(-2))
    .replace(/mmmm/g, "\u0003")
    .replace(/mmm/g, "\u0002")
    .replace(/mm/g, String(m).padStart(2, "0"))
    .replace(/dddd/g, "\u0005")
    .replace(/ddd/g, "\u0004")
    .replace(/dd/g, String(d).padStart(2, "0"))
    .replace(/\u0003/g, MONTHS_LONG[m - 1])
    .replace(/\u0002/g, MONTHS[m - 1])
    .replace(/\u0005/g, DAYS[wd])
    .replace(/\u0004/g, DAYS[wd].slice(0, 3));
}
function textFormat(n: number, f: string): string {
  const fl = f.toLowerCase();
  if (/[dmy]/.test(fl) && !/[0#]/.test(fl)) return formatDate(n, fl);
  if (fl.endsWith("%")) {
    const dp = (fl.split(".")[1] ?? "").replace("%", "").length;
    return group(n * 100, dp).replace(/,/g, fl.includes(",") ? "," : "") + "%";
  }
  const dp = (fl.split(".")[1] ?? "").replace(/[^0#]/g, "").length;
  const s = fl.includes(",") ? group(n, dp) : n.toFixed(dp);
  return f.replace(/[#0,]+(\.[#0]+)?/, s);
}

export function display(v: Scalar, fmt?: CellFormat): string {
  if (v === null) return "";
  if (isErr(v)) return v.error;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "string") return v;
  const f = fmt?.num ?? "general";
  const dp = fmt?.dp;
  switch (f) {
    case "number":
      return group(v, dp ?? 2);
    case "pkr":
      return (v < 0 ? "-Rs " : "Rs ") + group(Math.abs(v), dp ?? 0);
    case "usd":
      return (v < 0 ? "-$" : "$") + group(Math.abs(v), dp ?? 2);
    case "percent":
      return group(v * 100, dp ?? 1) + "%";
    case "date":
      return formatDate(v);
    default:
      return fmtGeneral(v);
  }
}
