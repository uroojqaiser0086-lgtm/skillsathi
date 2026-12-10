// Cleans a workbook sent from the browser: known fields only, size limits, safe values.
// Used by the server before re-grading, and by the importer for uploaded files.
import type { Cell, CellFormat, Chart, CondRule, FilterState, Sheet, Workbook } from "./engine";

export const LIMITS = { sheets: 12, cells: 20000, input: 1000, rows: 2000, cols: 60, cf: 30, charts: 12, name: 31 } as const;

const NUM = ["general", "number", "pkr", "usd", "percent", "date", "text"] as const;
const ALIGN = ["left", "center", "right"] as const;
const CF = ["gt", "lt", "eq", "between", "text", "dup", "blank", "top"] as const;
const CHART = ["column", "bar", "line", "pie"] as const;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const RANGE = /^\$?[A-Z]{1,3}\$?\d{1,4}(:\$?[A-Z]{1,3}\$?\d{1,4})?$/;
const ADDR = /^[A-Z]{1,3}\d{1,4}$/;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const oneOf = <T extends string>(v: unknown, xs: readonly T[]): T | undefined => (xs.includes(v as T) ? (v as T) : undefined);

function fmt(v: unknown): CellFormat | undefined {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const f: CellFormat = {};
  const num = oneOf(o.num, NUM);
  if (num) f.num = num;
  if (typeof o.dp === "number" && o.dp >= 0 && o.dp <= 6) f.dp = Math.floor(o.dp);
  if (o.bold === true) f.bold = true;
  if (o.italic === true) f.italic = true;
  const al = oneOf(o.align, ALIGN);
  if (al) f.align = al;
  if (typeof o.fill === "string" && COLOR.test(o.fill)) f.fill = o.fill;
  if (typeof o.color === "string" && COLOR.test(o.color)) f.color = o.color;
  return Object.keys(f).length ? f : undefined;
}

export function sanitizeWorkbook(raw: unknown): Workbook | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.sheets) || !o.sheets.length) return null;
  let total = 0;
  const names = new Set<string>();
  const sheets: Sheet[] = [];
  for (const s of o.sheets.slice(0, LIMITS.sheets)) {
    if (!s || typeof s !== "object") return null;
    const so = s as Record<string, unknown>;
    const name = str(so.name, LIMITS.name).replace(/[[\]*?/\\:']/g, "").trim();
    if (!name || names.has(name.toLowerCase())) return null;
    names.add(name.toLowerCase());
    const cells: Record<string, Cell> = {};
    if (so.cells && typeof so.cells === "object") {
      for (const [k, c] of Object.entries(so.cells as Record<string, unknown>)) {
        if (!ADDR.test(k) || !c || typeof c !== "object") continue;
        if (++total > LIMITS.cells) return null;
        const cc = c as Record<string, unknown>;
        const cell: Cell = { input: str(cc.input, LIMITS.input) };
        const f = fmt(cc.fmt);
        if (f) cell.fmt = f;
        if (cell.input || cell.fmt) cells[k] = cell;
      }
    }
    const rows = Math.min(LIMITS.rows, Math.max(1, Math.floor(Number(so.rows) || 40)));
    const cols = Math.min(LIMITS.cols, Math.max(1, Math.floor(Number(so.cols) || 12)));
    const sheet: Sheet = { name, cells, rows, cols };
    if (so.widths && typeof so.widths === "object") {
      const w: Record<number, number> = {};
      for (const [k, v] of Object.entries(so.widths as Record<string, unknown>)) if (/^\d{1,2}$/.test(k) && typeof v === "number") w[Number(k)] = Math.min(400, Math.max(40, Math.round(v)));
      sheet.widths = w;
    }
    if (Array.isArray(so.cf)) {
      sheet.cf = so.cf.slice(0, LIMITS.cf).flatMap((r): CondRule[] => {
        if (!r || typeof r !== "object") return [];
        const ro = r as Record<string, unknown>;
        const type = oneOf(ro.type, CF);
        const range = str(ro.range, 20).toUpperCase();
        const fill = typeof ro.fill === "string" && COLOR.test(ro.fill) ? ro.fill : "";
        if (!type || !RANGE.test(range) || !fill) return [];
        const rule: CondRule = { id: str(ro.id, 12) || Math.random().toString(36).slice(2, 8), range, type, fill };
        if (typeof ro.a === "string") rule.a = ro.a.slice(0, 60);
        if (typeof ro.b === "string") rule.b = ro.b.slice(0, 60);
        if (typeof ro.color === "string" && COLOR.test(ro.color)) rule.color = ro.color;
        return [rule];
      });
    }
    if (so.filter && typeof so.filter === "object") {
      const fo = so.filter as Record<string, unknown>;
      const range = str(fo.range, 20).toUpperCase();
      if (RANGE.test(range) && fo.cols && typeof fo.cols === "object") {
        const colsF: FilterState["cols"] = {};
        for (const [k, v] of Object.entries(fo.cols as Record<string, unknown>).slice(0, 40)) {
          if (!/^\d{1,2}$/.test(k) || !v || typeof v !== "object") continue;
          const vo = v as Record<string, unknown>;
          const rule: { values?: string[]; text?: string } = {};
          if (Array.isArray(vo.values)) rule.values = vo.values.filter((x): x is string => typeof x === "string").slice(0, 300).map((x) => x.slice(0, 120));
          if (typeof vo.text === "string") rule.text = vo.text.slice(0, 60);
          colsF[Number(k)] = rule;
        }
        sheet.filter = { range, cols: colsF };
      }
    }
    sheets.push(sheet);
  }
  const charts: Chart[] = [];
  if (Array.isArray(o.charts)) {
    for (const c of o.charts.slice(0, LIMITS.charts)) {
      if (!c || typeof c !== "object") continue;
      const co = c as Record<string, unknown>;
      const type = oneOf(co.type, CHART);
      const source = str(co.source, 20).toUpperCase();
      const sheet = str(co.sheet, LIMITS.name);
      const sourceSheet = str(co.sourceSheet, LIMITS.name);
      if (!type || !RANGE.test(source) || !names.has(sourceSheet.toLowerCase())) continue;
      charts.push({ id: str(co.id, 12) || Math.random().toString(36).slice(2, 8), type, source, sheet: names.has(sheet.toLowerCase()) ? sheet : sourceSheet, sourceSheet, title: str(co.title, 80) });
    }
  }
  return { sheets, charts };
}
