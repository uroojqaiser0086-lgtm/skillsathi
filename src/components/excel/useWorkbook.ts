"use client";
// Workbook state for the spreadsheet: the workbook, active sheet, selection and undo/redo.
// Every change goes through commit(), which keeps a history so Ctrl+Z / Ctrl+Y work.
import { useCallback, useMemo, useRef, useState } from "react";
import { Calc, addr, colName, parseAddr, shiftFormula, type Cell, type CellFormat, type Chart, type CondRule, type Sheet, type Workbook } from "@/lib/excel/engine";
import { deleteRows, insertRows, pivotCells, removeDuplicates, replaceSheet, sortRange, type PivotSpec } from "@/lib/excel/tools";

export type Sel = { r1: number; c1: number; r2: number; c2: number; ar: number; ac: number };
export const norm = (s: Sel) => ({ r1: Math.min(s.r1, s.r2), c1: Math.min(s.c1, s.c2), r2: Math.max(s.r1, s.r2), c2: Math.max(s.c1, s.c2) });
export const selStr = (s: Sel) => {
  const n = norm(s);
  return n.r1 === n.r2 && n.c1 === n.c2 ? addr(n.r1, n.c1) : `${addr(n.r1, n.c1)}:${addr(n.r2, n.c2)}`;
};

const MAX_HISTORY = 80;

export function useWorkbook(initial: Workbook, today?: number) {
  const [wb, setWb] = useState<Workbook>(initial);
  const [active, setActive] = useState(0);
  const [sel, setSel] = useState<Sel>({ r1: 0, c1: 0, r2: 0, c2: 0, ar: 0, ac: 0 });
  const past = useRef<Workbook[]>([]);
  const future = useRef<Workbook[]>([]);
  const [, tick] = useState(0);
  const calc = useMemo(() => new Calc(wb, today), [wb, today]);
  const sheet = wb.sheets[Math.min(active, wb.sheets.length - 1)];

  const commit = useCallback((next: Workbook | ((w: Workbook) => Workbook)) => {
    setWb((cur) => {
      const n = typeof next === "function" ? next(cur) : next;
      if (n === cur) return cur;
      past.current.push(cur);
      if (past.current.length > MAX_HISTORY) past.current.shift();
      future.current = [];
      return n;
    });
    tick((x) => x + 1);
  }, []);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    setWb((cur) => {
      future.current.push(cur);
      return prev;
    });
    tick((x) => x + 1);
  }, []);
  const redo = useCallback(() => {
    const nxt = future.current.pop();
    if (!nxt) return;
    setWb((cur) => {
      past.current.push(cur);
      return nxt;
    });
    tick((x) => x + 1);
  }, []);

  /** Replace everything (reset, load a draft, import) and clear history. */
  const load = useCallback((w: Workbook) => {
    past.current = [];
    future.current = [];
    setWb(w);
    setActive(0);
    setSel({ r1: 0, c1: 0, r2: 0, c2: 0, ar: 0, ac: 0 });
    tick((x) => x + 1);
  }, []);

  const editSheet = useCallback(
    (fn: (s: Sheet) => Sheet, si = active) => commit((w) => replaceSheet(w, si, fn(w.sheets[si]))),
    [active, commit],
  );

  const setInputs = useCallback(
    (changes: Record<string, string>, si = active) =>
      editSheet((s) => {
        const cells = { ...s.cells };
        let rows = s.rows;
        let cols = s.cols;
        for (const [k, v] of Object.entries(changes)) {
          const p = parseAddr(k)!;
          rows = Math.max(rows, p.r + 2);
          cols = Math.max(cols, p.c + 2);
          const prev = cells[k];
          if (v === "" && !prev?.fmt) delete cells[k];
          else cells[k] = { ...(prev ?? {}), input: v };
        }
        return { ...s, cells, rows: Math.min(rows, 2000), cols: Math.min(cols, 60) };
      }, si),
    [active, editSheet],
  );

  const forRange = (s: Sel, fn: (k: string, r: number, c: number) => void) => {
    const n = norm(s);
    for (let r = n.r1; r <= n.r2; r++) for (let c = n.c1; c <= n.c2; c++) fn(addr(r, c), r, c);
  };

  const formatSel = useCallback(
    (patch: Partial<CellFormat> | ((f: CellFormat) => CellFormat)) =>
      editSheet((s) => {
        const cells = { ...s.cells };
        forRange(sel, (k) => {
          const prev: Cell = cells[k] ?? { input: "" };
          const f = typeof patch === "function" ? patch(prev.fmt ?? {}) : { ...(prev.fmt ?? {}), ...patch };
          cells[k] = { ...prev, fmt: f };
        });
        return { ...s, cells };
      }),
    [editSheet, sel],
  );

  const clearSel = useCallback(() => {
    const ch: Record<string, string> = {};
    forRange(sel, (k) => (ch[k] = ""));
    setInputs(ch);
  }, [sel, setInputs]);

  /** Paste a block of inputs at the selection's anchor. Formulas shift like Excel unless values-only. */
  const paste = useCallback(
    (block: { inputs: string[][]; fromR: number; fromC: number; fmts?: (CellFormat | undefined)[][] }, valuesOnly = false) => {
      const n = norm(sel);
      const ch: Record<string, string> = {};
      const h = block.inputs.length;
      const w = block.inputs[0]?.length ?? 0;
      // pasting one cell into a bigger selection fills the selection
      const rows = h === 1 && w === 1 ? n.r2 - n.r1 + 1 : h;
      const cols = h === 1 && w === 1 ? n.c2 - n.c1 + 1 : w;
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols; j++) {
          const src = block.inputs[i % h][j % w];
          const r = n.r1 + i;
          const c = n.c1 + j;
          if (valuesOnly && src.startsWith("=")) {
            const v = calc.value(active, block.fromR + (i % h), block.fromC + (j % w));
            ch[addr(r, c)] = v === null ? "" : typeof v === "object" ? v.error : String(v);
          } else ch[addr(r, c)] = src.startsWith("=") ? shiftFormula(src, r - (block.fromR + (i % h)), c - (block.fromC + (j % w))) : src;
        }
      setInputs(ch);
      setSel({ r1: n.r1, c1: n.c1, r2: n.r1 + rows - 1, c2: n.c1 + cols - 1, ar: n.r1, ac: n.c1 });
    },
    [sel, calc, active, setInputs],
  );

  /** Fill handle / Ctrl+D / Ctrl+R: repeat the selected block across the target range, shifting formulas. */
  const fill = useCallback(
    (target: { r1: number; c1: number; r2: number; c2: number }, from = norm(sel)) => {
      const mod = (a: number, b: number) => ((a % b) + b) % b;
      const h = from.r2 - from.r1 + 1;
      const wd = from.c2 - from.c1 + 1;
      commit((w) => {
        const s = w.sheets[active];
        const cells = { ...s.cells };
        for (let r = target.r1; r <= target.r2; r++)
          for (let c = target.c1; c <= target.c2; c++) {
            if (r >= from.r1 && r <= from.r2 && c >= from.c1 && c <= from.c2) continue;
            const sr = from.r1 + mod(r - from.r1, h);
            const sc = from.c1 + mod(c - from.c1, wd);
            const src = s.cells[addr(sr, sc)];
            const input = src?.input ?? "";
            const v = input.startsWith("=") ? shiftFormula(input, r - sr, c - sc) : input;
            const k = addr(r, c);
            if (!v && !src?.fmt) delete cells[k];
            else cells[k] = { input: v, ...(src?.fmt ? { fmt: src.fmt } : {}) };
          }
        return replaceSheet(w, active, { ...s, cells, rows: Math.min(2000, Math.max(s.rows, target.r2 + 2)), cols: Math.min(60, Math.max(s.cols, target.c2 + 2)) });
      });
      setSel({ r1: Math.min(from.r1, target.r1), c1: Math.min(from.c1, target.c1), r2: Math.max(from.r2, target.r2), c2: Math.max(from.c2, target.c2), ar: from.r1, ac: from.c1 });
    },
    [sel, commit, active],
  );

  const sort = useCallback((range: string, col: number, asc: boolean, header: boolean) => commit((w) => sortRange(w, active, range, col, asc, header)), [active, commit]);
  const dedupe = useCallback(
    (range: string, keys: number[], header: boolean) => {
      const r = removeDuplicates(wb, active, range, keys, header);
      if (r.removed) commit(r.wb);
      return r.removed;
    },
    [wb, active, commit],
  );
  const setFilter = useCallback((f: Sheet["filter"]) => editSheet((s) => ({ ...s, filter: f ?? null })), [editSheet]);
  const addRule = useCallback((rule: Omit<CondRule, "id">) => editSheet((s) => ({ ...s, cf: [...(s.cf ?? []), { ...rule, id: Math.random().toString(36).slice(2, 8) }] })), [editSheet]);
  const removeRule = useCallback((id: string) => editSheet((s) => ({ ...s, cf: (s.cf ?? []).filter((r) => r.id !== id) })), [editSheet]);
  const delRows = useCallback(() => {
    const n = norm(sel);
    commit((w) => deleteRows(w, active, n.r1, n.r2));
  }, [sel, commit, active]);
  const insRows = useCallback(() => {
    const n = norm(sel);
    commit((w) => insertRows(w, active, n.r1, n.r2 - n.r1 + 1));
  }, [sel, commit, active]);

  const addSheet = useCallback(
    (name?: string, cells: Record<string, Cell> = {}, widths?: Record<number, number>) => {
      let idx = 0;
      commit((w) => {
        let base = name ?? `Sheet${w.sheets.length + 1}`;
        let k = 2;
        const has = (n: string) => w.sheets.some((s) => s.name.toLowerCase() === n.toLowerCase());
        const orig = base;
        while (has(base)) base = `${orig} ${k++}`;
        idx = w.sheets.length;
        return { ...w, sheets: [...w.sheets, { name: base, cells, rows: 40, cols: 14, ...(widths ? { widths } : {}) }] };
      });
      setTimeout(() => setActive(idx), 0);
    },
    [commit],
  );
  const renameSheet = useCallback(
    (si: number, name: string) => {
      const clean = name.replace(/[[\]*?/\\:']/g, "").trim().slice(0, 31);
      if (!clean) return false;
      if (wb.sheets.some((s, i) => i !== si && s.name.toLowerCase() === clean.toLowerCase())) return false;
      const old = wb.sheets[si].name;
      commit((w) => ({ ...w, sheets: w.sheets.map((s, i) => (i === si ? { ...s, name: clean } : s)), charts: w.charts.map((c) => ({ ...c, sheet: c.sheet === old ? clean : c.sheet, sourceSheet: c.sourceSheet === old ? clean : c.sourceSheet })) }));
      return true;
    },
    [wb, commit],
  );
  const deleteSheet = useCallback(
    (si: number) => {
      if (wb.sheets.length <= 1) return;
      const name = wb.sheets[si].name;
      commit((w) => ({ ...w, sheets: w.sheets.filter((_, i) => i !== si), charts: w.charts.filter((c) => c.sheet !== name && c.sourceSheet !== name) }));
      setActive(0);
    },
    [wb, commit],
  );

  const addChart = useCallback((c: Omit<Chart, "id">) => commit((w) => ({ ...w, charts: [...w.charts, { ...c, id: Math.random().toString(36).slice(2, 8) }] })), [commit]);
  const updateChart = useCallback((id: string, patch: Partial<Chart>) => commit((w) => ({ ...w, charts: w.charts.map((c) => (c.id === id ? { ...c, ...patch } : c)) })), [commit]);
  const removeChart = useCallback((id: string) => commit((w) => ({ ...w, charts: w.charts.filter((c) => c.id !== id) })), [commit]);

  const pivot = useCallback(
    (spec: PivotSpec, sheetName: string) => {
      const cells = pivotCells(wb, spec);
      addSheet(sheetName, cells, { 0: 170, 1: 130, 2: 130, 3: 130, 4: 130, 5: 130 });
    },
    [wb, addSheet],
  );

  const findReplace = useCallback(
    (find: string, replace: string, opts: { whole: boolean; caseSensitive: boolean; range?: Sel }) => {
      if (!find) return 0;
      const lim = opts.range ? norm(opts.range) : null;
      const s = wb.sheets[active];
      const cells = { ...s.cells };
      const re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), opts.caseSensitive ? "g" : "gi");
      let n = 0;
      for (const [k, c] of Object.entries(s.cells)) {
        if (c.input.startsWith("=")) continue;
        if (lim) {
          const p = parseAddr(k)!;
          if (p.r < lim.r1 || p.r > lim.r2 || p.c < lim.c1 || p.c > lim.c2) continue;
        }
        const hit = opts.whole ? (opts.caseSensitive ? c.input === find : c.input.toLowerCase() === find.toLowerCase()) : re.test(c.input);
        re.lastIndex = 0;
        if (!hit) continue;
        const next = opts.whole ? replace : c.input.replace(re, replace);
        if (next !== c.input) {
          cells[k] = { ...c, input: next };
          n++;
        }
      }
      if (n) commit(replaceSheet(wb, active, { ...s, cells }));
      return n;
    },
    [wb, active, commit],
  );

  return {
    wb,
    calc,
    sheet,
    active,
    setActive,
    sel,
    setSel,
    commit,
    load,
    undo,
    redo,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    setInputs,
    formatSel,
    clearSel,
    paste,
    fill,
    sort,
    dedupe,
    setFilter,
    addRule,
    removeRule,
    delRows,
    insRows,
    addSheet,
    renameSheet,
    deleteSheet,
    addChart,
    updateChart,
    removeChart,
    pivot,
    findReplace,
    editSheet,
  };
}

export type WorkbookApi = ReturnType<typeof useWorkbook>;
export { colName };
