// Workbook tools for the Excel Analytics Lab: building sheets, editing ranges, sort, filter,
// remove duplicates, conditional formatting, and the pivot summary. All functions return
// new objects (they don't change their inputs), so undo/redo is simple.
import { Calc, MONTHS, addr, colName, display, isErr, parseLiteral, parseRange, rangeStr, type Cell, type CondRule, type RangeRef, type Scalar, type Sheet, type Workbook } from "./engine";

export function makeSheet(name: string, rows: (string | number | null)[][], opts: { minRows?: number; minCols?: number; fmt?: Record<number, Cell["fmt"]>; header?: boolean } = {}): Sheet {
  const cells: Record<string, Cell> = {};
  rows.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v === null || v === "") return;
      const cell: Cell = { input: String(v) };
      const f = r === 0 && opts.header !== false ? { bold: true, fill: "#e8f3ee" } : opts.fmt?.[c];
      if (f) cell.fmt = { ...f };
      cells[addr(r, c)] = cell;
    }),
  );
  const width = Math.max(0, ...rows.map((r) => r.length));
  return { name, cells, rows: Math.max(opts.minRows ?? 40, rows.length + 15), cols: Math.max(opts.minCols ?? 12, width + 4) };
}

export function usedExtent(sh: Sheet): { rows: number; cols: number } {
  let rows = 0;
  let cols = 0;
  for (const k of Object.keys(sh.cells)) {
    if (!sh.cells[k].input) continue;
    const m = /^([A-Z]+)(\d+)$/.exec(k)!;
    const c = m[1].split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
    rows = Math.max(rows, Number(m[2]));
    cols = Math.max(cols, c);
  }
  return { rows, cols };
}

/** Values of a range as a 2D array (for charts, checks and exports). */
export function rangeValues(calc: Calc, si: number, g: RangeRef): Scalar[][] {
  const out: Scalar[][] = [];
  for (let r = g.r1; r <= g.r2; r++) {
    const row: Scalar[] = [];
    for (let c = g.c1; c <= g.c2; c++) row.push(calc.value(si, r, c));
    out.push(row);
  }
  return out;
}

function rowCells(sh: Sheet, r: number, c1: number, c2: number): (Cell | undefined)[] {
  const out: (Cell | undefined)[] = [];
  for (let c = c1; c <= c2; c++) out.push(sh.cells[addr(r, c)]);
  return out;
}
function writeRow(cells: Record<string, Cell>, r: number, c1: number, row: (Cell | undefined)[]) {
  row.forEach((cell, i) => {
    const k = addr(r, c1 + i);
    if (cell) cells[k] = cell;
    else delete cells[k];
  });
}

/** Sort the rows of a range by one column. Formulas move with their rows, as in Excel's data sort. */
export function sortRange(wb: Workbook, si: number, range: string, col: number, asc: boolean, header: boolean): Workbook {
  const g = parseRange(range);
  if (!g) return wb;
  const sh = wb.sheets[si];
  const calc = new Calc(wb);
  const start = header ? g.r1 + 1 : g.r1;
  const rows: { cells: (Cell | undefined)[]; key: Scalar }[] = [];
  for (let r = start; r <= g.r2; r++) rows.push({ cells: rowCells(sh, r, g.c1, g.c2), key: calc.value(si, r, col) });
  rows.sort((a, b) => {
    const x = a.key;
    const y = b.key;
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    const d = typeof x === "number" && typeof y === "number" ? x - y : String(display(x)).localeCompare(String(display(y)), undefined, { numeric: true, sensitivity: "base" });
    return asc ? d : -d;
  });
  const cells = { ...sh.cells };
  rows.forEach((row, i) => writeRow(cells, start + i, g.c1, row.cells));
  return replaceSheet(wb, si, { ...sh, cells });
}

/** Remove rows that repeat earlier rows on the chosen columns. Returns how many were removed. */
export function removeDuplicates(wb: Workbook, si: number, range: string, keyCols: number[], header: boolean): { wb: Workbook; removed: number } {
  const g = parseRange(range);
  if (!g) return { wb, removed: 0 };
  const sh = wb.sheets[si];
  const calc = new Calc(wb);
  const start = header ? g.r1 + 1 : g.r1;
  const seen = new Set<string>();
  const keep: (Cell | undefined)[][] = [];
  let removed = 0;
  for (let r = start; r <= g.r2; r++) {
    const key = keyCols.map((c) => String(display(calc.value(si, r, c))).trim().toLowerCase()).join("\u0001");
    const empty = keyCols.every((c) => calc.value(si, r, c) === null);
    if (!empty && seen.has(key)) {
      removed++;
      continue;
    }
    seen.add(key);
    keep.push(rowCells(sh, r, g.c1, g.c2));
  }
  const cells = { ...sh.cells };
  for (let r = start; r <= g.r2; r++) writeRow(cells, r, g.c1, keep[r - start] ?? rowCells({ ...sh, cells: {} }, r, g.c1, g.c2));
  return { wb: replaceSheet(wb, si, { ...sh, cells }), removed };
}

/** Delete whole rows (shifts everything below up), like Excel's Delete Row. */
export function deleteRows(wb: Workbook, si: number, r1: number, r2: number): Workbook {
  const sh = wb.sheets[si];
  const n = r2 - r1 + 1;
  const cells: Record<string, Cell> = {};
  for (const [k, v] of Object.entries(sh.cells)) {
    const m = /^([A-Z]+)(\d+)$/.exec(k)!;
    const r = Number(m[2]) - 1;
    if (r < r1) cells[k] = v;
    else if (r > r2) cells[`${m[1]}${r - n + 1}`] = v;
  }
  return replaceSheet(wb, si, { ...sh, cells });
}

/** Insert empty rows above r. */
export function insertRows(wb: Workbook, si: number, r: number, n = 1): Workbook {
  const sh = wb.sheets[si];
  const cells: Record<string, Cell> = {};
  for (const [k, v] of Object.entries(sh.cells)) {
    const m = /^([A-Z]+)(\d+)$/.exec(k)!;
    const row = Number(m[2]) - 1;
    cells[row >= r ? `${m[1]}${row + n + 1}` : k] = v;
  }
  return replaceSheet(wb, si, { ...sh, cells, rows: sh.rows + n });
}

export function replaceSheet(wb: Workbook, si: number, sh: Sheet): Workbook {
  const sheets = wb.sheets.slice();
  sheets[si] = sh;
  return { ...wb, sheets };
}

// ---------------------------------------------------------------- filter
/** Rows hidden by the sheet's filter. Filters compare what the cell shows. */
export function hiddenRows(calc: Calc, si: number): Set<number> {
  const sh = calc.wb.sheets[si];
  const out = new Set<number>();
  const f = sh.filter;
  if (!f) return out;
  const g = parseRange(f.range);
  if (!g) return out;
  for (let r = g.r1 + 1; r <= g.r2; r++) {
    for (const [cs, rule] of Object.entries(f.cols)) {
      const c = Number(cs);
      const shown = display(calc.value(si, r, c), sh.cells[addr(r, c)]?.fmt);
      if (rule.values && !rule.values.includes(shown)) out.add(r);
      if (rule.text && !shown.toLowerCase().includes(rule.text.toLowerCase())) out.add(r);
    }
  }
  return out;
}

export function distinctValues(calc: Calc, si: number, range: string, c: number): string[] {
  const g = parseRange(range);
  if (!g) return [];
  const sh = calc.wb.sheets[si];
  const set = new Set<string>();
  for (let r = g.r1 + 1; r <= g.r2; r++) set.add(display(calc.value(si, r, c), sh.cells[addr(r, c)]?.fmt));
  return [...set].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

/** The data block around a cell (like Ctrl+A in Excel): grows while a neighbouring row or column has data. */
export function currentRegion(calc: Calc, si: number, r: number, c: number): RangeRef {
  const sh = calc.wb.sheets[si];
  const filled = (rr: number, cc: number) => rr >= 0 && cc >= 0 && rr < sh.rows && cc < sh.cols && !!sh.cells[addr(rr, cc)]?.input;
  const g = { r1: r, c1: c, r2: r, c2: c };
  for (let guard = 0; guard < 400; guard++) {
    let grew = false;
    const rowHas = (rr: number) => {
      for (let cc = g.c1 - 1; cc <= g.c2 + 1; cc++) if (filled(rr, cc)) return true;
      return false;
    };
    const colHas = (cc: number) => {
      for (let rr = g.r1 - 1; rr <= g.r2 + 1; rr++) if (filled(rr, cc)) return true;
      return false;
    };
    if (rowHas(g.r2 + 1)) (g.r2++, (grew = true));
    if (g.r1 > 0 && rowHas(g.r1 - 1)) (g.r1--, (grew = true));
    if (colHas(g.c2 + 1)) (g.c2++, (grew = true));
    if (g.c1 > 0 && colHas(g.c1 - 1)) (g.c1--, (grew = true));
    if (!grew) break;
  }
  return g;
}

// ---------------------------------------------------------------- conditional formatting
export function cfStyles(calc: Calc, si: number): Map<string, { fill: string; color?: string }> {
  const sh = calc.wb.sheets[si];
  const out = new Map<string, { fill: string; color?: string }>();
  for (const rule of sh.cf ?? []) {
    const g = parseRange(rule.range);
    if (!g) continue;
    const vals: { k: string; v: Scalar }[] = [];
    for (let r = g.r1; r <= Math.min(g.r2, sh.rows - 1); r++) for (let c = g.c1; c <= g.c2; c++) vals.push({ k: addr(r, c), v: calc.value(si, r, c) });
    const a = rule.a !== undefined ? parseLiteral(rule.a).value : null;
    const b = rule.b !== undefined ? parseLiteral(rule.b).value : null;
    let test: (v: Scalar, k: string) => boolean;
    if (rule.type === "dup") {
      const count = new Map<string, number>();
      for (const { v } of vals) if (v !== null) count.set(String(v).toLowerCase(), (count.get(String(v).toLowerCase()) ?? 0) + 1);
      test = (v) => v !== null && (count.get(String(v).toLowerCase()) ?? 0) > 1;
    } else if (rule.type === "top") {
      const n = Math.max(1, Number(rule.a ?? 3));
      const nums = vals.map((x) => x.v).filter((v): v is number => typeof v === "number").sort((x, y) => y - x);
      const cut = nums[Math.min(n, nums.length) - 1];
      test = (v) => typeof v === "number" && cut !== undefined && v >= cut;
    } else if (rule.type === "blank") test = (v) => v === null || v === "";
    else if (rule.type === "text") test = (v) => typeof v === "string" && !!rule.a && v.toLowerCase().includes(rule.a.toLowerCase());
    else
      test = (v) => {
        if (typeof v !== "number" || isErr(v)) return rule.type === "eq" && v !== null && String(v).toLowerCase() === String(a ?? "").toLowerCase();
        const x = typeof a === "number" ? a : NaN;
        if (rule.type === "gt") return v > x;
        if (rule.type === "lt") return v < x;
        if (rule.type === "eq") return v === x;
        const y = typeof b === "number" ? b : NaN;
        return v >= Math.min(x, y) && v <= Math.max(x, y);
      };
    for (const { k, v } of vals) if (test(v, k)) out.set(k, { fill: rule.fill, color: rule.color });
  }
  return out;
}

export function addRule(sh: Sheet, rule: Omit<CondRule, "id">): Sheet {
  return { ...sh, cf: [...(sh.cf ?? []), { ...rule, id: Math.random().toString(36).slice(2, 8) }] };
}

// ---------------------------------------------------------------- pivot summary
export type PivotSpec = { sourceSheet: string; range: string; rowField: number; colField: number | null; valueField: number; agg: "sum" | "count" | "average" | "max" | "min" };

/**
 * SkillSathi's pivot summary: an educational equivalent of an Excel PivotTable. It writes a
 * summary table made of real SUMIFS / COUNTIFS / AVERAGEIFS / MAXIFS / MINIFS formulas that
 * point at the source data, so the summary is live and the learner can see how it works.
 */
export function pivotCells(wb: Workbook, spec: PivotSpec, at = { r: 0, c: 0 }): Record<string, Cell> {
  const si = wb.sheets.findIndex((s) => s.name === spec.sourceSheet);
  const g = parseRange(spec.range);
  if (si < 0 || !g) return {};
  const calc = new Calc(wb);
  const q = (s: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(s) ? s : `'${s}'`);
  const sheetRef = q(spec.sourceSheet);
  const col = (c: number) => `${sheetRef}!$${colName(c)}$${g.r1 + 2}:$${colName(c)}$${g.r2 + 1}`;
  const distinct = (c: number) => {
    const set = new Map<string, string>();
    for (let r = g.r1 + 1; r <= g.r2; r++) {
      const v = calc.value(si, r, c);
      if (v === null || isErr(v)) continue;
      const s = typeof v === "number" ? String(v) : String(v).trim();
      if (!set.has(s.toLowerCase())) set.set(s.toLowerCase(), s);
    }
    const vals = [...set.values()];
    const mi = (x: string) => MONTHS.findIndex((m) => x.toLowerCase().startsWith(m.toLowerCase()));
    if (vals.length && vals.every((v) => mi(v) >= 0)) return vals.sort((a, b) => mi(a) - mi(b));
    return vals.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  };
  const head = (c: number) => display(calc.value(si, g.r1, c));
  const fn = { sum: "SUMIFS", count: "COUNTIFS", average: "AVERAGEIFS", max: "MAXIFS", min: "MINIFS" }[spec.agg];
  const val = col(spec.valueField);
  const crit = (field: number, cellRef: string) => `${col(field)},${cellRef}`;
  const formula = (parts: string[]) => (spec.agg === "count" ? `=${fn}(${parts.join(",")})` : `=${fn}(${val},${parts.join(",")})`);
  const rowsVals = distinct(spec.rowField);
  const colsVals = spec.colField === null ? [] : distinct(spec.colField);
  const out: Record<string, Cell> = {};
  const put = (r: number, c: number, input: string, fmt?: Cell["fmt"]) => (out[addr(at.r + r, at.c + c)] = { input, fmt });
  const aggLabel = { sum: "Sum of", count: "Count of", average: "Average of", max: "Max of", min: "Min of" }[spec.agg];
  put(0, 0, `${aggLabel} ${head(spec.valueField)}`, { bold: true, fill: "#d8efe4" });
  put(1, 0, head(spec.rowField), { bold: true, fill: "#e8f3ee" });
  const ncols = Math.max(1, colsVals.length);
  if (colsVals.length) colsVals.forEach((v, j) => put(1, 1 + j, v, { bold: true, fill: "#e8f3ee", align: "right" }));
  else put(1, 1, `${aggLabel} ${head(spec.valueField)}`, { bold: true, fill: "#e8f3ee", align: "right" });
  put(1, 1 + ncols, "Grand Total", { bold: true, fill: "#e8f3ee", align: "right" });
  const numFmt = spec.agg === "count" ? undefined : { num: "number" as const, dp: 0 };
  rowsVals.forEach((v, i) => {
    const r = 2 + i;
    const rowCell = `$${colName(at.c)}${at.r + r + 1}`;
    put(r, 0, v);
    if (colsVals.length)
      colsVals.forEach((_, j) => {
        const colCell = `${colName(at.c + 1 + j)}$${at.r + 2}`;
        put(r, 1 + j, formula([crit(spec.rowField, rowCell), crit(spec.colField!, colCell)]), numFmt);
      });
    else put(r, 1, formula([crit(spec.rowField, rowCell)]), numFmt);
    put(r, 1 + ncols, formula([crit(spec.rowField, rowCell)]), { ...numFmt, bold: true });
  });
  const tr = 2 + rowsVals.length;
  put(tr, 0, "Grand Total", { bold: true, fill: "#e8f3ee" });
  for (let j = 0; j <= ncols; j++) {
    const c = at.c + 1 + j;
    const isGrand = j === ncols;
    const all = spec.agg === "count" ? `=COUNTA(${col(spec.valueField)})` : spec.agg === "sum" ? `=SUM(${val})` : `=${spec.agg === "average" ? "AVERAGE" : spec.agg.toUpperCase()}(${val})`;
    if (isGrand || !colsVals.length) put(tr, 1 + j, all, { ...numFmt, bold: true, fill: "#e8f3ee" });
    else put(tr, 1 + j, formula([crit(spec.colField!, `${colName(c)}$${at.r + 2}`)]), { ...numFmt, bold: true, fill: "#e8f3ee" });
  }
  return out;
}

// ---------------------------------------------------------------- CSV
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else cur += ch;
  }
  if (cur !== "" || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.slice(0, 2000).map((r) => r.slice(0, 40));
}

export function toCsv(calc: Calc, si: number): string {
  const sh = calc.wb.sheets[si];
  const { rows, cols } = usedExtent(sh);
  const lines: string[] = [];
  for (let r = 0; r < rows; r++) {
    const cells: string[] = [];
    for (let c = 0; c < cols; c++) {
      const s = display(calc.value(si, r, c), sh.cells[addr(r, c)]?.fmt);
      cells.push(/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    }
    lines.push(cells.join(","));
  }
  return lines.join("\n");
}

export { rangeStr };

/** Labels and series of a chart: first column = labels, other columns = series; row 1 = headers when it holds text. */
export function chartData(calc: Calc, chart: { source: string; sourceSheet: string }): { labels: string[]; series: { name: string; values: number[] }[] } {
  const si = calc.wb.sheets.findIndex((s) => s.name.toLowerCase() === chart.sourceSheet.toLowerCase());
  const g = parseRange(chart.source);
  if (si < 0 || !g) return { labels: [], series: [] };
  const v = rangeValues(calc, si, g);
  if (!v.length) return { labels: [], series: [] };
  const oneCol = g.c1 === g.c2;
  const hasHeader = v.length > 1 && v[0].slice(oneCol ? 0 : 1).some((x) => typeof x === "string");
  const body = hasHeader ? v.slice(1) : v;
  if (oneCol) return { labels: body.map((_, i) => String(i + 1)), series: [{ name: hasHeader ? String(v[0][0]) : "Series 1", values: body.map((r) => (typeof r[0] === "number" ? r[0] : 0)) }] };
  const rows = body.filter((r) => r.some((x) => x !== null));
  const labels = rows.map((r) => (r[0] === null ? "" : display(r[0])));
  const series = [];
  for (let c = 1; c < v[0].length; c++) series.push({ name: hasHeader ? display(v[0][c]) : `Series ${c}`, values: rows.map((r) => (typeof r[c] === "number" ? r[c] : 0)) as number[] });
  return { labels, series };
}
