"use client";
// SkillSathi's spreadsheet: a grid with row and column headers, formula bar, name box,
// selection, keyboard editing, copy/paste (formulas shift like Excel), fill handle, undo/redo,
// formatting, sort, filter, conditional formatting, charts, PivotTable summaries and sheets.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as RMouse, type PointerEvent as RPointer } from "react";
import { AlignCenter, AlignLeft, AlignRight, ArrowDownToLine, ArrowDownUp, BarChart3, Bold, ClipboardPaste, Copy, Eraser, Filter, Highlighter, Italic, Minus, Plus, Redo2, Replace, ScanLine, Rows3, Search, Table2, Trash2, Undo2 } from "lucide-react";
import { addr, colName, display, isErr, parseAddr, parseRange, type CellFormat, type Scalar } from "@/lib/excel/engine";
import { nameBoxTarget } from "@/lib/excel/nameBox";
import { cfStyles, currentRegion, distinctValues, hiddenRows } from "@/lib/excel/tools";
import { FN_HELP } from "@/lib/excel/fnHelp";
import { SUPPORTED_FUNCTIONS } from "@/lib/excel/engine";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";
import { ChartView } from "./ChartView";
import { ChartDialog, CfDialog, DedupeDialog, FindDialog, PivotDialog, SortDialog } from "./Dialogs";
import { norm, selStr, type Sel, type WorkbookApi } from "./useWorkbook";

const ROW_H = 26;
const HEAD_W = 44;
const HEAD_H = 24;
const DEF_W = 96;
const FILLS = ["#ffffff", "#fff7d6", "#e8f3ee", "#dbeafe", "#fde2e2", "#fde9cf", "#ede9fe", "#e5e7eb"];

type Edit = { si: number; r: number; c: number; text: string; fromBar?: boolean };
type Clip = { inputs: string[][]; fmts: (CellFormat | undefined)[][]; fromR: number; fromC: number; si: number; tsv: string };

const isFormulaMode = (t: string) => t.startsWith("=") && /[=(,+\-*/^&<>:]\s*$/.test(t);
const quoteSheet = (n: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(n) ? n : `'${n}'`);

/** F4: cycle the reference just before the caret through A1 → $A$1 → A$1 → $A1. */
function toggleAbs(text: string, caret: number): { text: string; caret: number } {
  const before = text.slice(0, caret);
  const m = /(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/.exec(before);
  if (!m) return { text, caret };
  const [all, d1, col, d2, row] = m;
  const state = (d1 ? 2 : 0) + (d2 ? 1 : 0);
  const next = { 0: ["$", "$"], 3: ["", "$"], 1: ["$", ""], 2: ["", ""] }[state as 0 | 1 | 2 | 3]!;
  const rep = `${next[0]}${col}${next[1]}${row}`;
  const start = before.length - all.length;
  return { text: text.slice(0, start) + rep + text.slice(caret), caret: start + rep.length };
}

export function Spreadsheet({ api, focus = [], readOnlySheets = [], onToast }: { api: WorkbookApi; focus?: string[]; readOnlySheets?: string[]; onToast?: (m: string) => void }) {
  const { p } = useApp();
  const { wb, calc, sheet, active, sel, setSel } = api;
  const [edit, setEditState] = useState<Edit | null>(null);
  const editRef = useRef<Edit | null>(null);
  const setEdit = (e: Edit | null) => {
    editRef.current = e;
    setEditState(e);
  };
  const [dialog, setDialog] = useState<null | "sort" | "cf" | "dedupe" | "find" | "pivot" | "chart">(null);
  const [filterMenu, setFilterMenu] = useState<number | null>(null);
  const [fillTarget, setFillTarget] = useState<{ r1: number; c1: number; r2: number; c2: number } | null>(null);
  const [renaming, setRenaming] = useState<number | null>(null);
  const [nameBox, setNameBox] = useState<string | null>(null);
  const clip = useRef<Clip | null>(null);
  const valuesOnly = useRef(false);
  const drag = useRef<null | "select" | "fill" | "ref">(null);
  const refPick = useRef<{ start: { r: number; c: number }; at: number; len: number } | null>(null);
  // Touch: "Select range" makes the next tap extend the selection (or the range in a formula).
  const [extend, setExtend] = useState(false);
  const lastRef = useRef<{ start: { r: number; c: number }; at: number; len: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const cellInput = useRef<HTMLInputElement>(null);
  const barInput = useRef<HTMLInputElement>(null);
  const toast = (m: string) => onToast?.(m);
  const locked = readOnlySheets.includes(sheet.name);

  const widths = useMemo(() => Array.from({ length: sheet.cols }, (_, c) => sheet.widths?.[c] ?? DEF_W), [sheet]);
  const colX = useMemo(() => {
    const xs = [0];
    for (const w of widths) xs.push(xs[xs.length - 1] + w);
    return xs;
  }, [widths]);
  const hidden = useMemo(() => hiddenRows(calc, active), [calc, active]);
  const rowY = useMemo(() => {
    const ys = [0];
    for (let r = 0; r < sheet.rows; r++) ys.push(ys[r] + (hidden.has(r) ? 0 : ROW_H));
    return ys;
  }, [sheet.rows, hidden]);
  const cf = useMemo(() => cfStyles(calc, active), [calc, active]);
  const focusSet = useMemo(() => {
    const s = new Set<string>();
    for (const f of focus) {
      const [sh, rg] = f.includes("!") ? f.split("!") : [sheet.name, f];
      if (sh.toLowerCase() !== sheet.name.toLowerCase()) continue;
      const g = parseRange(rg);
      if (!g) continue;
      for (let r = g.r1; r <= Math.min(g.r2, sheet.rows - 1); r++) for (let c = g.c1; c <= Math.min(g.c2, sheet.cols - 1); c++) s.add(`${r}:${c}`);
    }
    return s;
  }, [focus, sheet]);
  const filterG = sheet.filter ? parseRange(sheet.filter.range) : null;

  const n = norm(sel);
  const cur = sheet.cells[addr(sel.ar, sel.ac)];
  const barText = edit ? edit.text : (cur?.input ?? "");
  const parseErr = edit?.text.startsWith("=") ? null : cur?.input.startsWith("=") ? calc.parseError(cur.input) : null;

  useEffect(() => {
    if (!edit) gridRef.current?.focus({ preventScroll: true });
  }, [edit, active]);
  useEffect(() => {
    // keep the active cell visible
    const el = gridRef.current;
    if (!el || edit) return;
    const x = colX[sel.ac];
    const y = rowY[sel.ar];
    const w = widths[sel.ac] ?? DEF_W;
    if (x < el.scrollLeft) el.scrollLeft = x;
    else if (x + w + HEAD_W > el.scrollLeft + el.clientWidth) el.scrollLeft = x + w + HEAD_W - el.clientWidth + 4;
    if (y < el.scrollTop) el.scrollTop = y;
    else if (y + ROW_H + HEAD_H > el.scrollTop + el.clientHeight) el.scrollTop = y + ROW_H + HEAD_H - el.clientHeight + 4;
  }, [sel.ar, sel.ac, colX, rowY, widths, edit]);

  // ------------------------------------------------------------ editing
  const startEdit = (text?: string, fromBar = false) => {
    if (locked) return toast(p({ en: "This sheet is read-only in this exercise.", ur: "Is exercise mein yeh sheet sirf parhne ke liye hai." }));
    setEdit({ si: active, r: sel.ar, c: sel.ac, text: text ?? cur?.input ?? "", fromBar });
    setTimeout(() => {
      const el = fromBar ? barInput.current : cellInput.current;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    }, 0);
  };
  const commitEdit = (dr = 1, dc = 0) => {
    const edit = editRef.current;
    if (!edit) return;
    editRef.current = null;
    let text = edit.text;
    if (text.startsWith("=")) {
      const opens = (text.match(/\(/g) ?? []).length - (text.match(/\)/g) ?? []).length;
      if (opens > 0 && opens < 5) text += ")".repeat(opens);
    }
    api.setInputs({ [addr(edit.r, edit.c)]: text }, edit.si);
    if (edit.si !== active) api.setActive(edit.si);
    const r = Math.min(sheet.rows - 1, Math.max(0, edit.r + dr));
    const c = Math.min(sheet.cols - 1, Math.max(0, edit.c + dc));
    setSel({ r1: r, c1: c, r2: r, c2: c, ar: r, ac: c });
    setEdit(null);
  };
  const cancelEdit = () => {
    if (edit && edit.si !== active) api.setActive(edit.si);
    setEdit(null);
  };

  const insertRef = (r1: number, c1: number, r2 = r1, c2 = c1, replace?: { at: number; len: number }) => {
    if (!edit) return null;
    const prefix = edit.si !== active ? `${quoteSheet(sheet.name)}!` : "";
    const ref = prefix + (r1 === r2 && c1 === c2 ? addr(r1, c1) : `${addr(Math.min(r1, r2), Math.min(c1, c2))}:${addr(Math.max(r1, r2), Math.max(c1, c2))}`);
    const at = replace ? replace.at : edit.text.length;
    const len = replace ? replace.len : 0;
    const text = edit.text.slice(0, at) + ref + edit.text.slice(at + len);
    setEdit({ ...edit, text });
    return { at, len: ref.length };
  };

  // ------------------------------------------------------------ selection helpers
  const visibleStep = (r: number, d: number) => {
    let x = r + d;
    while (x >= 0 && x < sheet.rows && hidden.has(x)) x += d;
    return Math.min(sheet.rows - 1, Math.max(0, x));
  };
  const move = (dr: number, dc: number, extend: boolean) => {
    if (extend) {
      const r2 = dr ? visibleStep(sel.r2, dr) : sel.r2;
      const c2 = Math.min(sheet.cols - 1, Math.max(0, sel.c2 + dc));
      setSel({ ...sel, r2, c2 });
    } else {
      const r = dr ? visibleStep(sel.ar, dr) : sel.ar;
      const c = Math.min(sheet.cols - 1, Math.max(0, sel.ac + dc));
      setSel({ r1: r, c1: c, r2: r, c2: c, ar: r, ac: c });
    }
  };

  const copy = (cut = false) => {
    const inputs: string[][] = [];
    const fmts: (CellFormat | undefined)[][] = [];
    const lines: string[] = [];
    for (let r = n.r1; r <= n.r2; r++) {
      const row: string[] = [];
      const fr: (CellFormat | undefined)[] = [];
      const shown: string[] = [];
      for (let c = n.c1; c <= n.c2; c++) {
        const cell = sheet.cells[addr(r, c)];
        row.push(cell?.input ?? "");
        fr.push(cell?.fmt);
        shown.push(display(calc.value(active, r, c), cell?.fmt));
      }
      inputs.push(row);
      fmts.push(fr);
      lines.push(shown.join("\t"));
    }
    const tsv = lines.join("\n");
    clip.current = { inputs, fmts, fromR: n.r1, fromC: n.c1, si: active, tsv };
    try {
      void navigator.clipboard?.writeText(tsv);
    } catch {
      /* clipboard may be blocked; the internal clipboard still works */
    }
    if (cut) api.clearSel();
    toast(cut ? p({ en: "Cut. Select where to paste and press Ctrl+V.", ur: "Cut ho gaya. Jahan paste karna ho select karke Ctrl+V dabayein." }) : p({ en: "Copied. Ctrl+V pastes formulas, Ctrl+Shift+V pastes values.", ur: "Copy ho gaya. Ctrl+V formulas paste karta hai, Ctrl+Shift+V values." }));
  };
  const pasteFrom = (text: string | null) => {
    if (locked) return;
    const c = clip.current;
    if (c && (text === null || text.replace(/\r/g, "") === c.tsv)) {
      if (c.si !== active || valuesOnly.current) {
        // values across sheets / paste values: use the shown values from the source
        if (valuesOnly.current) {
          const vals = c.inputs.map((row, i) => row.map((_, j) => {
            const v = calc.value(c.si, c.fromR + i, c.fromC + j);
            return v === null ? "" : isErr(v) ? v.error : String(v);
          }));
          api.paste({ inputs: vals, fromR: c.fromR, fromC: c.fromC });
        } else api.paste({ inputs: c.inputs, fromR: c.fromR, fromC: c.fromC });
      } else api.paste({ inputs: c.inputs, fromR: c.fromR, fromC: c.fromC });
    } else if (text) {
      const rows = text.replace(/\r/g, "").replace(/\n$/, "").split("\n").map((l) => l.split("\t"));
      api.paste({ inputs: rows, fromR: n.r1, fromC: n.c1 });
    }
    valuesOnly.current = false;
  };

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (dialog) return;
    const pending = editRef.current;
    if (pending) {
      // keys typed before the editor got focus: keep them
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setEdit({ ...pending, text: pending.text + e.key });
      } else if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        commitEdit(e.key === "Enter" ? 1 : 0, e.key === "Tab" ? 1 : 0);
      } else if (e.key === "Escape") cancelEdit();
      return;
    }
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key;
    if (ctrl) {
      const lk = k.toLowerCase();
      if (lk === "z") { e.preventDefault(); return e.shiftKey ? api.redo() : api.undo(); }
      if (lk === "y") { e.preventDefault(); return api.redo(); }
      if (lk === "c") { e.preventDefault(); return copy(false); }
      if (lk === "x") { e.preventDefault(); return locked ? undefined : copy(true); }
      if (lk === "v") { valuesOnly.current = e.shiftKey; return; } // the paste event does the work
      if (lk === "d") { e.preventDefault(); if (n.r2 > n.r1) api.fill({ r1: n.r1 + 1, c1: n.c1, r2: n.r2, c2: n.c2 }, { r1: n.r1, c1: n.c1, r2: n.r1, c2: n.c2 }); return; }
      if (lk === "r") { e.preventDefault(); if (n.c2 > n.c1) api.fill({ r1: n.r1, c1: n.c1 + 1, r2: n.r2, c2: n.c2 }, { r1: n.r1, c1: n.c1, r2: n.r2, c2: n.c1 }); return; }
      if (lk === "b") { e.preventDefault(); return api.formatSel((f) => ({ ...f, bold: !f.bold })); }
      if (lk === "i") { e.preventDefault(); return api.formatSel((f) => ({ ...f, italic: !f.italic })); }
      if (lk === "a") { e.preventDefault(); const g = currentRegion(calc, active, sel.ar, sel.ac); return setSel({ ...g, ar: sel.ar, ac: sel.ac }); }
      if (lk === "f" || lk === "h") { e.preventDefault(); return setDialog("find"); }
      if (k === "ArrowDown" || k === "ArrowUp") {
        e.preventDefault();
        let r = sel.ar;
        const d = k === "ArrowDown" ? 1 : -1;
        while (r + d >= 0 && r + d < sheet.rows && sheet.cells[addr(r + d, sel.ac)]?.input) r += d;
        if (r === sel.ar) r = d > 0 ? sheet.rows - 1 : 0;
        return setSel(e.shiftKey ? { ...sel, r2: r } : { r1: r, c1: sel.ac, r2: r, c2: sel.ac, ar: r, ac: sel.ac });
      }
      return;
    }
    if (k.startsWith("Arrow")) {
      e.preventDefault();
      return move(k === "ArrowDown" ? 1 : k === "ArrowUp" ? -1 : 0, k === "ArrowRight" ? 1 : k === "ArrowLeft" ? -1 : 0, e.shiftKey);
    }
    if (k === "Enter") { e.preventDefault(); return move(e.shiftKey ? -1 : 1, 0, false); }
    if (k === "Tab") { e.preventDefault(); return move(0, e.shiftKey ? -1 : 1, false); }
    if (k === "F2") { e.preventDefault(); return startEdit(); }
    if (k === "Delete" || k === "Backspace") { e.preventDefault(); if (!locked) api.clearSel(); return; }
    if (k.length === 1 && !e.altKey) { e.preventDefault(); startEdit(k); }
  };

  const onEditKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!edit) return;
    if (e.key === "Enter") { e.preventDefault(); return commitEdit(e.shiftKey ? -1 : 1, 0); }
    if (e.key === "Tab") { e.preventDefault(); return commitEdit(0, e.shiftKey ? -1 : 1); }
    if (e.key === "Escape") { e.preventDefault(); return cancelEdit(); }
    if (e.key === "F4") {
      e.preventDefault();
      const el = e.currentTarget;
      const r = toggleAbs(edit.text, el.selectionStart ?? edit.text.length);
      setEdit({ ...edit, text: r.text });
      setTimeout(() => el.setSelectionRange(r.caret, r.caret), 0);
    }
    if (!edit.fromBar && !edit.text.startsWith("=") && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      commitEdit(e.key === "ArrowDown" ? 1 : -1, 0);
    }
  };

  // ------------------------------------------------------------ mouse
  const cellAt = (e: { clientX: number; clientY: number }) => {
    const el = gridRef.current!;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left + el.scrollLeft - HEAD_W;
    const y = e.clientY - rect.top + el.scrollTop - HEAD_H;
    let c = colX.findIndex((v, i) => i < widths.length && x >= v && x < colX[i + 1]);
    if (c < 0) c = x < 0 ? 0 : widths.length - 1;
    let r = rowY.findIndex((v, i) => i < sheet.rows && !hidden.has(i) && y >= v && y < rowY[i + 1]);
    if (r < 0) r = y < 0 ? 0 : sheet.rows - 1;
    return { r, c };
  };
  const onCellDown = (e: RMouse, r: number, c: number) => {
    if (e.button !== 0) return;
    const lr = lastRef.current;
    if (extend && edit && lr && edit.text.length === lr.at + lr.len) {
      // in a formula: the last cell tapped becomes a range up to this one
      e.preventDefault();
      insertRef(lr.start.r, lr.start.c, r, c, { at: lr.at, len: lr.len });
      lastRef.current = null;
      return setExtend(false);
    }
    if (edit && edit.text.startsWith("=") && (isFormulaMode(edit.text) || refPick.current)) {
      e.preventDefault();
      const res = insertRef(r, c);
      lastRef.current = res ? { start: { r, c }, at: res.at, len: res.len } : null;
      if (res) refPick.current = { start: { r, c }, at: res.at, len: res.len };
      drag.current = "ref";
      return;
    }
    if (edit) commitEdit(0, 0);
    if (extend && !edit) {
      setSel({ ...sel, r2: r, c2: c });
      return setExtend(false);
    }
    if (e.shiftKey) setSel({ ...sel, r2: r, c2: c });
    else setSel({ r1: r, c1: c, r2: r, c2: c, ar: r, ac: c });
    drag.current = "select";
    gridRef.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const mv = (e: MouseEvent) => {
      if (!drag.current || !gridRef.current) return;
      const { r, c } = cellAt(e);
      if (drag.current === "select") setSel((s) => (s.r2 === r && s.c2 === c ? s : { ...s, r2: r, c2: c }));
      else if (drag.current === "fill") setFillTarget(targetFor(r, c)); else if (drag.current === "ref" && refPick.current) {
        const rp = refPick.current;
        const res = insertRef(rp.start.r, rp.start.c, r, c, { at: rp.at, len: rp.len });
        if (res) refPick.current = { ...rp, len: res.len };
      }
    };
    const up = () => {
      if (drag.current === "fill" && fillTarget) api.fill(fillTarget);
      if (drag.current === "ref") {
        refPick.current = null;
        setTimeout(() => {
          const el = edit?.fromBar ? barInput.current : cellInput.current;
          el?.focus();
          if (el) el.setSelectionRange(el.value.length, el.value.length);
        }, 0);
      }
      drag.current = null;
      setFillTarget(null);
    };
    window.addEventListener("mousemove", mv);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousemove", mv);
      window.removeEventListener("mouseup", up);
    };
  });

  /** Where a drag of the fill handle to this cell would fill: down, up, right or left. */
  const targetFor = (r: number, c: number) => {
    const dr = r > n.r2 ? r - n.r2 : r < n.r1 ? r - n.r1 : 0;
    const dc = c > n.c2 ? c - n.c2 : c < n.c1 ? c - n.c1 : 0;
    if (!dr && !dc) return null;
    if (Math.abs(dr) >= Math.abs(dc)) return dr > 0 ? { r1: n.r1, c1: n.c1, r2: r, c2: n.c2 } : { r1: r, c1: n.c1, r2: n.r2, c2: n.c2 };
    return dc > 0 ? { r1: n.r1, c1: n.c1, r2: n.r2, c2: c } : { r1: n.r1, c1: c, r2: n.r2, c2: n.c2 };
  };
  // Fingers: drag the fill handle itself. The sheet scrolls when the finger nears an edge.
  const touchFill = useRef<ReturnType<typeof targetFor>>(null);
  const onFillTouch = (e: RPointer<HTMLDivElement>) => {
    const el = gridRef.current;
    if (e.pointerType === "mouse" || !el || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = el.getBoundingClientRect();
    if (e.clientY > box.bottom - 36) el.scrollTop += 14;
    else if (e.clientY < box.top + HEAD_H + 12) el.scrollTop -= 14;
    if (e.clientX > box.right - 28) el.scrollLeft += 14;
    const { r, c } = cellAt(e);
    touchFill.current = targetFor(r, c);
    setFillTarget(touchFill.current);
  };
  /** "Fill down" button: a selected block copies its first row down; a single cell fills as far as the table goes. */
  const fillDown = () => {
    if (n.r2 > n.r1) return api.fill({ r1: n.r1 + 1, c1: n.c1, r2: n.r2, c2: n.c2 }, { r1: n.r1, c1: n.c1, r2: n.r1, c2: n.c2 });
    const has = (r: number, c: number) => !!sheet.cells[addr(r, c)]?.input;
    if (!has(n.r1, n.c1)) return toast(p({ en: "Tap the cell that has your formula first, then Fill down.", ur: "Pehle woh cell dabayein jis mein formula hai, phir Fill down." }));
    const cols = [...Array(sheet.cols).keys()].filter((c) => c < n.c1 || c > n.c2).sort((a, b) => Math.abs(a - n.c1) - Math.abs(b - n.c1) || a - b);
    const guide = cols.find((c) => has(n.r2, c) && has(n.r2 + 1, c));
    if (guide === undefined) return toast(p({ en: "No rows below to fill. To choose how far, tap Select range, then the last cell.", ur: "Neeche fill karne ko rows nahi. Kahan tak fill karna hai: Select range dabayein, phir aakhri cell." }));
    let r = n.r2;
    while (r + 1 < sheet.rows && has(r + 1, guide)) r++;
    api.fill({ r1: n.r1, c1: n.c1, r2: r, c2: n.c2 });
    toast(p({ en: `Filled down to row ${r + 1}. Undo if that's too far.`, ur: `Row ${r + 1} tak fill ho gaya. Zyada ho to Undo.` }));
  };

  const fillDownToData = () => {
    // double-click the fill handle: fill down as far as the column to the left has data
    const left = n.c1 > 0 ? n.c1 - 1 : n.c2 + 1;
    let r = n.r2;
    while (r + 1 < sheet.rows && sheet.cells[addr(r + 1, left)]?.input) r++;
    if (r > n.r2) api.fill({ r1: n.r1, c1: n.c1, r2: r, c2: n.c2 });
  };

  const jump = (txt: string) => {
    const { sheet: i, range: g } = nameBoxTarget(txt, wb.sheets.map((s) => s.name));
    if (i !== null) api.setActive(i);
    if (g) setSel({ ...g, ar: g.r1, ac: g.c1 });
    setNameBox(null);
    // Back to the grid so typing goes into the cell, not the name box.
    setTimeout(() => gridRef.current?.focus({ preventScroll: true }), 0);
  };

  // ------------------------------------------------------------ function hints
  const fnHint = (() => {
    if (!edit?.text.startsWith("=")) return null;
    const t = edit.text;
    let depth = 0;
    for (let i = t.length - 1; i >= 0; i--) {
      if (t[i] === ")") depth++;
      else if (t[i] === "(") {
        if (depth === 0) {
          const m = /([A-Za-z.]+)$/.exec(t.slice(0, i));
          return m ? FN_HELP[m[1].toUpperCase()] ?? `${m[1].toUpperCase()}(...)` : null;
        }
        depth--;
      }
    }
    return null;
  })();
  const suggestions = (() => {
    if (!edit?.text.startsWith("=")) return [];
    const m = /([A-Za-z]{2,})$/.exec(edit.text);
    if (!m) return [];
    const q = m[1].toUpperCase();
    return SUPPORTED_FUNCTIONS.filter((f) => f.startsWith(q) && f !== q).slice(0, 6);
  })();
  const applySuggestion = (f: string) => {
    if (!edit) return;
    setEdit({ ...edit, text: edit.text.replace(/([A-Za-z]{2,})$/, `${f}(`) });
    setTimeout(() => (edit.fromBar ? barInput.current : cellInput.current)?.focus(), 0);
  };

  const fmtOf = (f: CellFormat | undefined) => f ?? {};
  const curF = fmtOf(cur?.fmt);
  const totalW = HEAD_W + colX[colX.length - 1];
  const totalH = HEAD_H + rowY[rowY.length - 1];
  const charts = wb.charts.filter((c) => c.sheet === sheet.name);
  // A new chart appears under the grid: bring it into view and put the cursor in its title.
  const chartCount = useRef(charts.length);
  const lastChartId = charts.length ? charts[charts.length - 1].id : null;
  useEffect(() => {
    const grew = charts.length > chartCount.current;
    chartCount.current = charts.length;
    if (!grew || !lastChartId) return;
    const el = document.querySelector<HTMLElement>(`[data-chart-id="${lastChartId}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    el.classList.add("ring-2", "ring-emerald-500");
    const t = window.setTimeout(() => el.classList.remove("ring-2", "ring-emerald-500"), 1800);
    return () => window.clearTimeout(t);
  }, [charts.length, lastChartId]);
  const filterCols = filterG ? Array.from({ length: filterG.c2 - filterG.c1 + 1 }, (_, i) => filterG.c1 + i) : [];

  const btn = "inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md px-1.5 text-[13px] text-slate-700 hover:bg-slate-100 disabled:opacity-40";
  const T = (en: string, ur: string) => p({ en, ur });

  return (
    <div className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 px-2 py-1.5" onMouseDown={(e) => e.target instanceof HTMLButtonElement && e.preventDefault()}>
        <button className={btn} title={T("Undo (Ctrl+Z)", "Undo (Ctrl+Z)")} onClick={api.undo} disabled={!api.canUndo}><Undo2 size={16} /></button>
        <button className={btn} title={T("Redo (Ctrl+Y)", "Redo (Ctrl+Y)")} onClick={api.redo} disabled={!api.canRedo}><Redo2 size={16} /></button>
        <span className="mx-1 h-5 w-px bg-slate-200" />
        <button className={btn} title={T("Copy (Ctrl+C)", "Copy (Ctrl+C)")} onClick={() => copy(false)}><Copy size={15} /></button>
        <button className={btn} title={T("Paste values (Ctrl+Shift+V)", "Values paste (Ctrl+Shift+V)")} onClick={() => { valuesOnly.current = true; pasteFrom(null); }} disabled={!clip.current}><ClipboardPaste size={15} /><span className="text-[11px]">123</span></button>
        <span className="mx-1 h-5 w-px bg-slate-200" />
        <select aria-label={T("Number format", "Number format")} className="h-8 rounded-md border border-slate-200 bg-white px-1.5 text-[13px]" value={curF.num ?? "general"} onChange={(e) => api.formatSel({ num: e.target.value as CellFormat["num"] })}>
          <option value="general">General</option>
          <option value="number">Number 1,234.00</option>
          <option value="pkr">Rs (PKR)</option>
          <option value="usd">$ (USD)</option>
          <option value="percent">Percent %</option>
          <option value="date">Date</option>
          <option value="text">Text</option>
        </select>
        <button className={btn} title={T("Fewer decimals", "Kam decimals")} onClick={() => api.formatSel((f) => ({ ...f, dp: Math.max(0, (f.dp ?? (f.num === "percent" ? 1 : 2)) - 1) }))}><Minus size={13} />.0</button>
        <button className={btn} title={T("More decimals", "Zyada decimals")} onClick={() => api.formatSel((f) => ({ ...f, dp: Math.min(6, (f.dp ?? (f.num === "pkr" ? 0 : f.num === "percent" ? 1 : 2)) + 1) }))}><Plus size={13} />.0</button>
        <button className={`${btn} ${curF.bold ? "bg-slate-200" : ""}`} title="Bold (Ctrl+B)" onClick={() => api.formatSel((f) => ({ ...f, bold: !curF.bold }))}><Bold size={15} /></button>
        <button className={`${btn} ${curF.italic ? "bg-slate-200" : ""}`} title="Italic (Ctrl+I)" onClick={() => api.formatSel((f) => ({ ...f, italic: !curF.italic }))}><Italic size={15} /></button>
        <button className={btn} title={T("Align left", "Left")} onClick={() => api.formatSel({ align: "left" })}><AlignLeft size={15} /></button>
        <button className={btn} title={T("Centre", "Center")} onClick={() => api.formatSel({ align: "center" })}><AlignCenter size={15} /></button>
        <button className={btn} title={T("Align right", "Right")} onClick={() => api.formatSel({ align: "right" })}><AlignRight size={15} /></button>
        <div className="group relative">
          <button className={btn} title={T("Fill colour", "Rang")}><Highlighter size={15} /></button>
          <div className="absolute left-0 top-8 z-30 hidden max-w-[calc(100vw-24px)] flex-wrap gap-1 rounded-md border border-slate-200 bg-white p-1.5 shadow-lg group-focus-within:flex group-hover:flex">
            {FILLS.map((f) => <button key={f} aria-label={f} className="h-7 w-7 rounded border border-slate-300 sm:h-5 sm:w-5" style={{ background: f }} onClick={() => api.formatSel({ fill: f === "#ffffff" ? undefined : f })} />)}
          </div>
        </div>
        <button className={btn} title={T("Clear contents (Delete)", "Mitayein (Delete)")} onClick={api.clearSel} disabled={locked}><Eraser size={15} /></button>
        <span className="mx-1 h-5 w-px bg-slate-200" />
        <button className={btn} onClick={() => setDialog("sort")} disabled={locked}><ArrowDownUp size={15} />{T("Sort", "Sort")}</button>
        <button className={`${btn} ${sheet.filter ? "bg-emerald-100 text-emerald-800" : ""}`} onClick={() => {
          if (sheet.filter) return api.setFilter(null);
          const g = n.r1 === n.r2 && n.c1 === n.c2 ? currentRegion(calc, active, sel.ar, sel.ac) : n;
          api.setFilter({ range: `${addr(g.r1, g.c1)}:${addr(g.r2, g.c2)}`, cols: {} });
        }}><Filter size={15} />{T("Filter", "Filter")}</button>
        <button className={btn} onClick={() => setDialog("cf")}><Highlighter size={15} />{T("Conditional", "Conditional")}</button>
        <button className={btn} onClick={() => setDialog("dedupe")} disabled={locked}><Table2 size={15} />{T("Remove duplicates", "Duplicates hatayein")}</button>
        <button className={btn} onClick={() => setDialog("find")} disabled={locked}><Replace size={15} />{T("Find & replace", "Find & replace")}</button>
        <span className="mx-1 h-5 w-px bg-slate-200" />
        <button className={btn} onClick={() => setDialog("chart")}><BarChart3 size={15} />{T("Insert chart", "Chart lagayein")}</button>
        <button className={btn} onClick={() => setDialog("pivot")}><Table2 size={15} />{T("PivotTable summary", "PivotTable summary")}</button>
        <button className={btn} title={T("Insert rows above", "Upar rows lagayein")} onClick={api.insRows} disabled={locked}><Rows3 size={15} />+</button>
        <button className={btn} title={T("Delete selected rows", "Select rows delete karein")} onClick={api.delRows} disabled={locked}><Trash2 size={15} /></button>
      </div>

      {/* fill down and range selection, always one tap away on phones */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-emerald-50/60 px-2 py-1.5">
        <button type="button" onClick={fillDown} disabled={locked} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-[13px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-40 lg:h-8" title={T("Copy this cell's formula down the column (Ctrl+D)", "Is cell ka formula neeche copy karein (Ctrl+D)")} data-testid="fill-down"><ArrowDownToLine size={16} aria-hidden /> {T("Fill down", "Fill down")}</button>
        <button type="button" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => setExtend((x) => !x)} aria-pressed={extend} className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold lg:hidden ${extend ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-300 bg-white text-slate-700"}`} data-testid="select-range"><ScanLine size={16} aria-hidden /> {extend ? T("Tap the last cell", "Aakhri cell dabayein") : T("Select range", "Range select")}</button>
        <span className="hidden text-[12px] text-slate-600 sm:inline lg:hidden">{T("or drag the green square", "ya sabz chokor kheenchein")}</span>
      </div>

      {/* formula bar */}
      <div className="relative flex items-center gap-2 border-b border-slate-200 px-2 py-1">
        <input aria-label={T("Name box", "Name box")} className="h-8 w-28 rounded-md border border-slate-200 px-2 font-mono text-[13px]" value={nameBox ?? selStr(sel)} onFocus={() => setNameBox(selStr(sel))} onChange={(e) => setNameBox(e.target.value)} onBlur={() => setNameBox(null)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); jump(e.currentTarget.value); } if (e.key === "Escape") { e.preventDefault(); setNameBox(null); gridRef.current?.focus({ preventScroll: true }); } }} />
        <span className="font-serif text-sm italic text-slate-600">fx</span>
        <input
          ref={barInput}
          aria-label={T("Formula bar", "Formula bar")}
          className="h-8 min-w-0 flex-1 rounded-md border border-slate-200 px-2 font-mono text-[13px] focus:border-emerald-500 focus:outline-none"
          value={barText}
          readOnly={locked}
          onFocus={() => !edit && !locked && startEdit(undefined, true)}
          onChange={(e) => (edit ? setEdit({ ...edit, text: e.target.value }) : startEdit(e.target.value, true))}
          onKeyDown={onEditKey}
          onBlur={(e) => {
            if (drag.current === "ref" || !editRef.current || e.relatedTarget === cellInput.current) return;
            commitEdit(0, 0);
          }}
        />
        {(fnHint || suggestions.length > 0) && (
          <div className="absolute left-[160px] top-[38px] z-30 max-w-[560px] rounded-md border border-slate-200 bg-white p-1.5 text-[12px] shadow-lg">
            {fnHint && <div className="px-1 font-mono text-slate-700">{fnHint}</div>}
            {suggestions.map((f) => (
              <button key={f} className="block w-full rounded px-1 py-0.5 text-left font-mono hover:bg-emerald-50" onMouseDown={(e) => { e.preventDefault(); applySuggestion(f); }}>
                {f} <span className="text-slate-400">{FN_HELP[f]?.replace(f, "") ?? ""}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {parseErr && <div className="border-b border-rose-200 bg-rose-50 px-3 py-1 text-[12px] text-rose-700">{parseErr}</div>}
      {edit && edit.si !== active && <div className="border-b border-sky-200 bg-sky-50 px-3 py-1 text-[12px] text-sky-800">{T(`Click a cell or drag a range on ${sheet.name} to add it to your formula, then press Enter.`, `${sheet.name} par cell click karein ya range drag karein, phir Enter dabayein.`)}</div>}

      {/* grid */}
      <div
        ref={gridRef}
        tabIndex={0}
        role="grid"
        aria-label={sheet.name}
        className="light-island relative min-h-[320px] flex-1 overflow-auto bg-white outline-none"
        style={{ maxHeight: "62vh" }}
        onKeyDown={onGridKey}
        onPaste={(e) => { if (edit) return; e.preventDefault(); pasteFrom(e.clipboardData.getData("text")); }}
      >
        <div className="relative" style={{ width: totalW, height: totalH }}>
          {/* column headers */}
          <div className="sticky top-0 z-20 flex" style={{ height: HEAD_H, width: totalW }}>
            <div className="sticky left-0 z-30 border-b border-r border-slate-200 bg-slate-100" style={{ width: HEAD_W }} />
            {widths.map((w, c) => (
              <div key={c} onMouseDown={() => setSel({ r1: 0, c1: c, r2: sheet.rows - 1, c2: c, ar: 0, ac: c })} className={`flex shrink-0 select-none items-center justify-center border-b border-r border-slate-200 text-[11px] font-medium ${c >= n.c1 && c <= n.c2 ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-600"}`} style={{ width: w }}>
                {colName(c)}
              </div>
            ))}
          </div>
          {/* rows */}
          {Array.from({ length: sheet.rows }, (_, r) =>
            hidden.has(r) ? null : (
              <div key={r} className="absolute left-0 flex" style={{ top: HEAD_H + rowY[r], height: ROW_H }}>
                <div onMouseDown={() => setSel({ r1: r, c1: 0, r2: r, c2: sheet.cols - 1, ar: r, ac: 0 })} className={`sticky left-0 z-10 flex shrink-0 select-none items-center justify-center border-b border-r border-slate-200 text-[11px] ${r >= n.r1 && r <= n.r2 ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-600"}`} style={{ width: HEAD_W }}>
                  {r + 1}
                </div>
                {widths.map((w, c) => {
                  const k = addr(r, c);
                  const cell = sheet.cells[k];
                  const v: Scalar = cell?.input ? calc.value(active, r, c) : null;
                  const f = cell?.fmt ?? {};
                  const cs = cf.get(k);
                  const err = isErr(v);
                  const num = typeof v === "number";
                  const align = f.align ?? (num || err ? "right" : typeof v === "boolean" ? "center" : "left");
                  const isFilterHead = filterG && r === filterG.r1 && c >= filterG.c1 && c <= filterG.c2;
                  const filtered = isFilterHead && sheet.filter?.cols[c];
                  return (
                    <div
                      key={c}
                      onMouseDown={(e) => onCellDown(e, r, c)}
                      onDoubleClick={() => startEdit()}
                      className={`relative shrink-0 select-none overflow-hidden whitespace-nowrap border-b border-r border-slate-100 px-1.5 text-[13px] leading-[25px] ${focusSet.has(`${r}:${c}`) ? "outline outline-2 -outline-offset-2 outline-amber-400" : ""}`}
                      style={{ width: w, background: cs?.fill ?? f.fill, color: err ? "#be123c" : (cs?.color ?? f.color ?? ((cs?.fill ?? f.fill) ? "#1f2937" : undefined)), fontWeight: f.bold ? 600 : undefined, fontStyle: f.italic ? "italic" : undefined, textAlign: align }}
                      title={err ? `${v.error}` : undefined}
                    >
                      {display(v, f)}
                      {isFilterHead && (
                        <button aria-label={T("Filter options", "Filter options")} className={`absolute right-0.5 top-1 flex h-[18px] w-[18px] items-center justify-center rounded border text-[10px] ${filtered ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-600"}`} onMouseDown={(e) => { e.stopPropagation(); setFilterMenu(c); }}>
                          ▾
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ),
          )}
          {/* selection overlay */}
          <div className="pointer-events-none absolute z-[5] border-2 border-emerald-600 bg-emerald-500/10" style={{ left: HEAD_W + colX[n.c1], top: HEAD_H + rowY[n.r1], width: colX[n.c2 + 1] - colX[n.c1], height: rowY[n.r2 + 1] - rowY[n.r1] }} />
          {fillTarget && <div className="pointer-events-none absolute z-[6] border-2 border-dashed border-emerald-700" style={{ left: HEAD_W + colX[fillTarget.c1], top: HEAD_H + rowY[fillTarget.r1], width: colX[fillTarget.c2 + 1] - colX[fillTarget.c1], height: rowY[fillTarget.r2 + 1] - rowY[fillTarget.r1] }} />}
          {!edit && !locked && (
            <div
              title={T("Drag to fill. Double-click to fill down.", "Fill ke liye drag karein. Neeche fill ke liye double-click.")}
              className="ss-fill absolute z-[7] h-2.5 w-2.5 cursor-crosshair border border-white bg-emerald-700"
              style={{ left: HEAD_W + colX[n.c2 + 1] - 5, top: HEAD_H + rowY[n.r2 + 1] - 5 }}
              onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); if (!window.matchMedia("(pointer: coarse)").matches) drag.current = "fill"; }}
              onDoubleClick={fillDownToData}
              onPointerDown={(e) => {
                if (e.pointerType === "mouse") return;
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                touchFill.current = null;
              }}
              onPointerMove={onFillTouch}
              onPointerUp={(e) => {
                if (e.pointerType === "mouse") return;
                if (touchFill.current) api.fill(touchFill.current);
                touchFill.current = null;
                setFillTarget(null);
              }}
              onPointerCancel={() => { touchFill.current = null; setFillTarget(null); }}
              data-testid="fill-handle"
            />
          )}
          {/* in-cell editor */}
          {edit && edit.si === active && (
            <input
              ref={cellInput}
              aria-label={T("Cell editor", "Cell editor")}
              className="absolute z-[8] border-2 border-emerald-600 bg-white px-1 font-mono text-[13px] outline-none"
              style={{ left: HEAD_W + colX[edit.c], top: HEAD_H + rowY[edit.r], width: Math.max(widths[edit.c] ?? DEF_W, 220), height: ROW_H }}
              value={edit.text}
              onChange={(e) => setEdit({ ...edit, text: e.target.value })}
              onKeyDown={onEditKey}
              onBlur={(e) => {
                if (drag.current === "ref" || !editRef.current) return;
                if (e.relatedTarget === barInput.current) return setEdit({ ...editRef.current, fromBar: true });
                commitEdit(0, 0);
              }}
            />
          )}
        </div>
      </div>

      {/* sheet tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-200 bg-slate-50 px-2 py-1">
        {wb.sheets.map((s, i) =>
          renaming === i ? (
            <input key={i} autoFocus defaultValue={s.name} className="h-7 w-32 rounded border border-emerald-500 px-1 text-[12px]" onBlur={(e) => { if (!api.renameSheet(i, e.target.value)) toast(T("That name is empty or already used.", "Yeh naam khaali hai ya pehle se hai.")); setRenaming(null); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setRenaming(null); }} />
          ) : (
            <button key={i} onMouseDown={(e) => { if (edit && edit.text.startsWith("=")) e.preventDefault(); }} onClick={() => { api.setActive(i); if (!edit) setSel({ r1: 0, c1: 0, r2: 0, c2: 0, ar: 0, ac: 0 }); }} onDoubleClick={() => !readOnlySheets.includes(s.name) && setRenaming(i)} className={`h-7 shrink-0 rounded-md px-3 text-[12px] ${i === active ? "bg-white font-semibold text-emerald-800 shadow-sm ring-1 ring-slate-200" : "text-slate-600 hover:bg-white"}`}>
              {s.name}
            </button>
          ),
        )}
        <button className="h-7 rounded-md px-2 text-[12px] text-slate-600 hover:bg-white" onClick={() => api.addSheet()} title={T("Add sheet", "Sheet barhayein")}><Plus size={14} /></button>
        {wb.sheets.length > 1 && !readOnlySheets.includes(sheet.name) && (
          <button className="ml-auto h-7 rounded-md px-2 text-[12px] text-slate-500 hover:bg-white hover:text-rose-700" onClick={() => { if (confirmDelete()) api.deleteSheet(active); }}>{T("Delete sheet", "Sheet delete")}</button>
        )}
      </div>

      {/* charts on this sheet */}
      {charts.length > 0 && (
        <div className="grid gap-3 border-t border-slate-200 bg-slate-50 p-3 md:grid-cols-2">
          {charts.map((ch) => (
            <div key={ch.id} data-chart-id={ch.id} className="rounded-lg border border-slate-200 bg-white p-2 transition-shadow">
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <input aria-label={T("Chart title", "Chart title")} className="h-7 min-w-0 flex-1 rounded border border-slate-200 px-1.5 text-[12px]" value={ch.title} onChange={(e) => api.updateChart(ch.id, { title: e.target.value.slice(0, 80) })} placeholder={T("Chart title", "Chart ka title")} />
                <select aria-label={T("Chart type", "Chart type")} className="h-7 rounded border border-slate-200 text-[12px]" value={ch.type} onChange={(e) => api.updateChart(ch.id, { type: e.target.value as typeof ch.type })}>
                  <option value="column">Column</option>
                  <option value="bar">Bar</option>
                  <option value="line">Line</option>
                  <option value="pie">Pie</option>
                </select>
                <span className="font-mono text-[11px] text-slate-500">{ch.sourceSheet}!{ch.source}</span>
                <button aria-label={T("Delete chart", "Chart delete")} className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700" onClick={() => api.removeChart(ch.id)}><Trash2 size={14} /></button>
              </div>
              <ChartView chart={ch} calc={calc} />
            </div>
          ))}
        </div>
      )}

      {filterMenu !== null && sheet.filter && (
        <FilterMenu
          values={distinctValues(calc, active, sheet.filter.range, filterMenu)}
          selected={sheet.filter.cols[filterMenu]?.values}
          title={display(calc.value(active, filterG!.r1, filterMenu))}
          onClose={() => setFilterMenu(null)}
          onSort={(asc) => { api.sort(sheet.filter!.range, filterMenu, asc, true); setFilterMenu(null); }}
          onApply={(vals) => {
            const cols = { ...sheet.filter!.cols };
            if (vals) cols[filterMenu] = { values: vals };
            else delete cols[filterMenu];
            api.setFilter({ ...sheet.filter!, cols });
            setFilterMenu(null);
          }}
          p={p}
        />
      )}
      {dialog === "sort" && <SortDialog api={api} onClose={() => setDialog(null)} />}
      {dialog === "cf" && <CfDialog api={api} onClose={() => setDialog(null)} />}
      {dialog === "dedupe" && <DedupeDialog api={api} onClose={() => setDialog(null)} onDone={(k: number) => toast(k ? T(`${k} duplicate rows removed.`, `${k} duplicate rows hata di gayin.`) : T("No duplicates found.", "Koi duplicate nahi mila."))} />}
      {dialog === "find" && <FindDialog api={api} onClose={() => setDialog(null)} onDone={(k: number) => toast(T(`${k} cells replaced.`, `${k} cells badle gaye.`))} />}
      {dialog === "pivot" && <PivotDialog api={api} onClose={() => setDialog(null)} />}
      {dialog === "chart" && <ChartDialog api={api} onClose={() => setDialog(null)} />}
    </div>
  );

  function confirmDelete() {
    return typeof window !== "undefined" && window.confirm(T(`Delete the sheet "${sheet.name}"? You can undo with Ctrl+Z.`, `Sheet "${sheet.name}" delete karein? Ctrl+Z se undo ho sakta hai.`));
  }
}

function FilterMenu({ values, selected, title, onClose, onApply, onSort, p }: { values: string[]; selected?: string[]; title: string; onClose: () => void; onApply: (v: string[] | null) => void; onSort: (asc: boolean) => void; p: (b: { en: string; ur: string }) => string }) {
  const [pick, setPick] = useState<Set<string>>(new Set(selected ?? values));
  const [q, setQ] = useState("");
  const shown = values.filter((v) => v.toLowerCase().includes(q.toLowerCase()));
  return (
    <Portal>
    <div className="fixed inset-0 z-[75] flex items-start justify-center bg-slate-900/20 pt-24" onMouseDown={onClose}>
      <div className="w-72 rounded-lg border border-slate-200 bg-white p-3 shadow-xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-2 text-sm font-semibold">{p({ en: `Filter: ${title}`, ur: `Filter: ${title}` })}</div>
        <div className="mb-2 flex gap-1">
          <button className="flex-1 rounded border border-slate-200 px-2 py-1 text-[12px] hover:bg-slate-50" onClick={() => onSort(true)}>{p({ en: "Sort A→Z / smallest", ur: "Sort A→Z / chhota" })}</button>
          <button className="flex-1 rounded border border-slate-200 px-2 py-1 text-[12px] hover:bg-slate-50" onClick={() => onSort(false)}>{p({ en: "Sort Z→A / largest", ur: "Sort Z→A / bara" })}</button>
        </div>
        <div className="relative mb-2">
          <Search size={13} className="absolute left-2 top-2 text-slate-400" />
          <input className="h-7 w-full rounded border border-slate-200 pl-7 text-[12px]" placeholder={p({ en: "Search", ur: "Search" })} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 border-b border-slate-100 pb-1 text-[12px]">
          <input type="checkbox" checked={pick.size === values.length} onChange={(e) => setPick(new Set(e.target.checked ? values : []))} /> {p({ en: "(Select all)", ur: "(Sab select)" })}
        </label>
        <div className="max-h-56 overflow-auto py-1">
          {shown.map((v) => (
            <label key={v} className="flex items-center gap-2 py-0.5 text-[12px]">
              <input type="checkbox" checked={pick.has(v)} onChange={(e) => { const s = new Set(pick); if (e.target.checked) s.add(v); else s.delete(v); setPick(s); }} />
              <span className={v === "" ? "italic text-slate-400" : ""}>{v === "" ? "(Blanks)" : v}</span>
            </label>
          ))}
        </div>
        <div className="mt-2 flex justify-end gap-2">
          <button className="rounded px-3 py-1 text-[12px] text-slate-600 hover:bg-slate-100" onClick={() => onApply(null)}>{p({ en: "Clear filter", ur: "Filter hatayein" })}</button>
          <button className="rounded bg-emerald-700 px-3 py-1 text-[12px] font-medium text-white hover:bg-emerald-800" onClick={() => onApply(pick.size === values.length ? null : [...pick])}>OK</button>
        </div>
      </div>
    </div>
    </Portal>
  );
}
