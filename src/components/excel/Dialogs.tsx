"use client";
// Dialogs for the spreadsheet: sort, conditional formatting, remove duplicates, find and
// replace, PivotTable summary and insert chart.
import { useMemo, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { addr, colName, display, parseRange, type ChartType, type CondRule } from "@/lib/excel/engine";
import { currentRegion } from "@/lib/excel/tools";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";
import { norm, selStr, type WorkbookApi } from "./useWorkbook";

function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  return (
    <Portal>
    <div className="fixed inset-0 z-[75] flex items-start justify-center overflow-auto bg-slate-900/30 p-4 pt-20" onMouseDown={onClose}>
      <div role="dialog" aria-label={title} className="w-full max-w-md rounded-xl bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <button aria-label="Close" className="rounded p-1 text-slate-500 hover:bg-slate-100" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="space-y-3 px-4 py-3 text-[13px]">{children}</div>
        <div className="flex justify-end gap-2 border-t border-slate-100 px-4 py-3">{footer}</div>
      </div>
    </div>
    </Portal>
  );
}
const input = "h-8 w-full rounded-md border border-slate-300 px-2 text-[13px] focus:border-emerald-600 focus:outline-none";
const primary = "rounded-md bg-emerald-700 px-4 py-1.5 text-[13px] font-medium text-white hover:bg-emerald-800 disabled:opacity-50";
const ghost = "rounded-md px-3 py-1.5 text-[13px] text-slate-600 hover:bg-slate-100";

/** The table the dialog acts on: the selection, or the data block around the active cell. */
function useTable(api: WorkbookApi) {
  return useMemo(() => {
    const n = norm(api.sel);
    const g = n.r1 === n.r2 && n.c1 === n.c2 ? currentRegion(api.calc, api.active, api.sel.ar, api.sel.ac) : n;
    const heads = Array.from({ length: g.c2 - g.c1 + 1 }, (_, i) => {
      const v = api.calc.value(api.active, g.r1, g.c1 + i);
      return { c: g.c1 + i, label: v === null ? colName(g.c1 + i) : `${colName(g.c1 + i)}: ${display(v)}` };
    });
    return { g, range: `${addr(g.r1, g.c1)}:${addr(g.r2, g.c2)}`, heads };
  }, [api.sel, api.calc, api.active]);
}

export function SortDialog({ api, onClose }: { api: WorkbookApi; onClose: () => void }) {
  const { p } = useApp();
  const t = useTable(api);
  const [col, setCol] = useState(api.sel.ac);
  const [asc, setAsc] = useState(true);
  const [header, setHeader] = useState(true);
  return (
    <Modal title={p({ en: "Sort", ur: "Sort" })} onClose={onClose} footer={<><button className={ghost} onClick={onClose}>{p({ en: "Cancel", ur: "Cancel" })}</button><button className={primary} onClick={() => { api.sort(t.range, col, asc, header); onClose(); }}>{p({ en: "Sort", ur: "Sort" })}</button></>}>
      <p className="text-slate-600">{p({ en: `Sorting ${t.range}. Whole rows move together.`, ur: `${t.range} sort ho raha hai. Poori rows saath chalti hain.` })}</p>
      <label className="block">{p({ en: "Sort by", ur: "Is se sort" })}<select className={input} value={col} onChange={(e) => setCol(Number(e.target.value))}>{t.heads.map((h) => <option key={h.c} value={h.c}>{h.label}</option>)}</select></label>
      <label className="block">{p({ en: "Order", ur: "Tarteeb" })}<select className={input} value={asc ? "asc" : "desc"} onChange={(e) => setAsc(e.target.value === "asc")}><option value="asc">{p({ en: "A to Z / smallest to largest", ur: "A se Z / chhote se bara" })}</option><option value="desc">{p({ en: "Z to A / largest to smallest", ur: "Z se A / bare se chhota" })}</option></select></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} /> {p({ en: "My data has headers (keep row 1 on top)", ur: "Data mein headers hain (row 1 upar rahe)" })}</label>
    </Modal>
  );
}

const CF_TYPES: { v: CondRule["type"]; en: string; ur: string; a?: boolean; b?: boolean }[] = [
  { v: "gt", en: "Greater than", ur: "Se zyada", a: true },
  { v: "lt", en: "Less than", ur: "Se kam", a: true },
  { v: "between", en: "Between", ur: "Darmiyan", a: true, b: true },
  { v: "eq", en: "Equal to", ur: "Barabar", a: true },
  { v: "text", en: "Text contains", ur: "Text mein ho", a: true },
  { v: "blank", en: "Cell is blank", ur: "Cell khaali hai" },
  { v: "dup", en: "Duplicate values", ur: "Duplicate values" },
  { v: "top", en: "Top N values", ur: "Top N values", a: true },
];
const CF_COLORS = [
  { fill: "#fde2e2", color: "#9f1239", en: "Light red", ur: "Halka laal" },
  { fill: "#d9f2e3", color: "#065f46", en: "Light green", ur: "Halka sabz" },
  { fill: "#fff1c2", color: "#854d0e", en: "Yellow", ur: "Peela" },
  { fill: "#dbeafe", color: "#1e3a8a", en: "Light blue", ur: "Halka neela" },
];

export function CfDialog({ api, onClose }: { api: WorkbookApi; onClose: () => void }) {
  const { p } = useApp();
  const [range, setRange] = useState(selStr(api.sel));
  const [type, setType] = useState<CondRule["type"]>("gt");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [color, setColor] = useState(0);
  const def = CF_TYPES.find((x) => x.v === type)!;
  const ok = !!parseRange(range.toUpperCase()) && (!def.a || a.trim() !== "") && (!def.b || b.trim() !== "");
  const rules = api.sheet.cf ?? [];
  return (
    <Modal title={p({ en: "Conditional formatting", ur: "Conditional formatting" })} onClose={onClose} footer={<><button className={ghost} onClick={onClose}>{p({ en: "Close", ur: "Band" })}</button><button className={primary} disabled={!ok} onClick={() => { api.addRule({ range: range.toUpperCase().replace(/\$/g, ""), type, a: def.a ? a.trim() : undefined, b: def.b ? b.trim() : undefined, fill: CF_COLORS[color].fill, color: CF_COLORS[color].color }); onClose(); }}>{p({ en: "Add rule", ur: "Rule lagayein" })}</button></>}>
      <label className="block">{p({ en: "Apply to range", ur: "Is range par" })}<input className={`${input} font-mono`} value={range} onChange={(e) => setRange(e.target.value)} /></label>
      <label className="block">{p({ en: "Format cells if…", ur: "Cells format karein agar…" })}<select className={input} value={type} onChange={(e) => setType(e.target.value as CondRule["type"])}>{CF_TYPES.map((t) => <option key={t.v} value={t.v}>{p(t)}</option>)}</select></label>
      {def.a && <div className="flex gap-2"><input className={input} placeholder={type === "top" ? "3" : type === "text" ? "Over" : "0"} value={a} onChange={(e) => setA(e.target.value)} />{def.b && <input className={input} placeholder="100" value={b} onChange={(e) => setB(e.target.value)} />}</div>}
      <div className="flex flex-wrap gap-2">{CF_COLORS.map((c, i) => <button key={c.fill} onClick={() => setColor(i)} className={`rounded-md border px-2 py-1 text-[12px] ${color === i ? "ring-2 ring-emerald-600" : ""}`} style={{ background: c.fill, color: c.color }}>{p(c)}</button>)}</div>
      {rules.length > 0 && (
        <div className="border-t border-slate-100 pt-2">
          <div className="mb-1 font-medium">{p({ en: "Rules on this sheet", ur: "Is sheet ke rules" })}</div>
          {rules.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-0.5">
              <span><span className="mr-1 inline-block h-3 w-3 rounded" style={{ background: r.fill }} /> <span className="font-mono">{r.range}</span> · {p(CF_TYPES.find((t) => t.v === r.type)!)} {r.a ?? ""}{r.b ? ` – ${r.b}` : ""}</span>
              <button className="text-[12px] text-rose-700 hover:underline" onClick={() => api.removeRule(r.id)}>{p({ en: "Remove", ur: "Hatayein" })}</button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

export function DedupeDialog({ api, onClose, onDone }: { api: WorkbookApi; onClose: () => void; onDone: (n: number) => void }) {
  const { p } = useApp();
  const t = useTable(api);
  const [header, setHeader] = useState(true);
  const [keys, setKeys] = useState<Set<number>>(new Set(t.heads.map((h) => h.c)));
  return (
    <Modal title={p({ en: "Remove duplicates", ur: "Duplicates hatayein" })} onClose={onClose} footer={<><button className={ghost} onClick={onClose}>{p({ en: "Cancel", ur: "Cancel" })}</button><button className={primary} disabled={!keys.size} onClick={() => { onDone(api.dedupe(t.range, [...keys], header)); onClose(); }}>{p({ en: "Remove", ur: "Hatayein" })}</button></>}>
      <p className="text-slate-600">{p({ en: `Table ${t.range}. A row is a duplicate when every ticked column matches an earlier row. The first copy is kept.`, ur: `Table ${t.range}. Row duplicate hai jab har tick wala column pichhli row se mile. Pehli copy rehti hai.` })}</p>
      <label className="flex items-center gap-2"><input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} /> {p({ en: "My data has headers", ur: "Data mein headers hain" })}</label>
      <div className="max-h-48 overflow-auto rounded border border-slate-200 p-2">
        {t.heads.map((h) => <label key={h.c} className="flex items-center gap-2 py-0.5"><input type="checkbox" checked={keys.has(h.c)} onChange={(e) => { const s = new Set(keys); if (e.target.checked) s.add(h.c); else s.delete(h.c); setKeys(s); }} /> {h.label}</label>)}
      </div>
    </Modal>
  );
}

export function FindDialog({ api, onClose, onDone }: { api: WorkbookApi; onClose: () => void; onDone: (n: number) => void }) {
  const { p } = useApp();
  const [find, setFind] = useState("");
  const [rep, setRep] = useState("");
  const [whole, setWhole] = useState(true);
  const [cs, setCs] = useState(false);
  const [inSel, setInSel] = useState(false);
  const n = norm(api.sel);
  const multi = n.r1 !== n.r2 || n.c1 !== n.c2;
  return (
    <Modal title={p({ en: "Find and replace", ur: "Dhoondein aur badlein" })} onClose={onClose} footer={<><button className={ghost} onClick={onClose}>{p({ en: "Close", ur: "Band" })}</button><button className={primary} disabled={!find} onClick={() => onDone(api.findReplace(find, rep, { whole, caseSensitive: cs, range: inSel ? api.sel : undefined }))}>{p({ en: "Replace all", ur: "Sab badlein" })}</button></>}>
      <label className="block">{p({ en: "Find", ur: "Dhoondein" })}<input autoFocus className={input} value={find} onChange={(e) => setFind(e.target.value)} /></label>
      <label className="block">{p({ en: "Replace with", ur: "Is se badlein" })}<input className={input} value={rep} onChange={(e) => setRep(e.target.value)} /></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={whole} onChange={(e) => setWhole(e.target.checked)} /> {p({ en: "Match entire cell (safer: 'Lahore' won't change 'Lahore Cantt')", ur: "Poora cell mile (mehfooz: 'Lahore' se 'Lahore Cantt' nahi badlega)" })}</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={cs} onChange={(e) => setCs(e.target.checked)} /> {p({ en: "Match case", ur: "Capitals bhi milayein" })}</label>
      {multi && <label className="flex items-center gap-2"><input type="checkbox" checked={inSel} onChange={(e) => setInSel(e.target.checked)} /> {p({ en: `Only in the selection (${selStr(api.sel)})`, ur: `Sirf selection mein (${selStr(api.sel)})` })}</label>}
      <p className="text-[12px] text-slate-500">{p({ en: "Formulas are not changed. Tip: replace extra spaces with TRIM in a helper column instead.", ur: "Formulas nahi badalte. Tip: extra spaces ke liye helper column mein TRIM use karein." })}</p>
    </Modal>
  );
}

export function PivotDialog({ api, onClose }: { api: WorkbookApi; onClose: () => void }) {
  const { p } = useApp();
  const t = useTable(api);
  const [rowF, setRowF] = useState(t.heads[Math.min(2, t.heads.length - 1)]?.c ?? t.g.c1);
  const [colF, setColF] = useState<number | null>(null);
  const [valF, setValF] = useState(t.heads[t.heads.length - 1]?.c ?? t.g.c1);
  const [agg, setAgg] = useState<"sum" | "count" | "average" | "max" | "min">("sum");
  const [name, setName] = useState("Summary");
  const big = t.g.r2 - t.g.r1 < 1;
  return (
    <Modal title={p({ en: "PivotTable summary", ur: "PivotTable summary" })} onClose={onClose} footer={<><button className={ghost} onClick={onClose}>{p({ en: "Cancel", ur: "Cancel" })}</button><button className={primary} disabled={big} onClick={() => { api.pivot({ sourceSheet: api.sheet.name, range: t.range, rowField: rowF, colField: colF, valueField: valF, agg }, name.trim() || "Summary"); onClose(); }}>{p({ en: "Create on a new sheet", ur: "Nayi sheet par banayein" })}</button></>}>
      <p className="rounded-md bg-amber-50 p-2 text-[12px] text-amber-900">{p({ en: `Source: ${api.sheet.name}!${t.range}. This is SkillSathi's educational PivotTable: it writes live SUMIFS / COUNTIFS formulas you can inspect, so it updates when the data changes. Excel's PivotTable has more features (drag fields, refresh, filters).`, ur: `Source: ${api.sheet.name}!${t.range}. Yeh SkillSathi ka seekhne wala PivotTable hai: yeh live SUMIFS / COUNTIFS formulas likhta hai jo aap dekh sakte hain, taake data badalne par update ho. Excel ke PivotTable mein zyada features hain (fields drag, refresh, filters).` })}</p>
      <label className="block">{p({ en: "Rows (group by)", ur: "Rows (group by)" })}<select className={input} value={rowF} onChange={(e) => setRowF(Number(e.target.value))}>{t.heads.map((h) => <option key={h.c} value={h.c}>{h.label}</option>)}</select></label>
      <label className="block">{p({ en: "Columns (optional)", ur: "Columns (ikhtiyari)" })}<select className={input} value={colF ?? ""} onChange={(e) => setColF(e.target.value === "" ? null : Number(e.target.value))}><option value="">{p({ en: "(none)", ur: "(koi nahi)" })}</option>{t.heads.map((h) => <option key={h.c} value={h.c}>{h.label}</option>)}</select></label>
      <div className="flex gap-2">
        <label className="block flex-1">{p({ en: "Values", ur: "Values" })}<select className={input} value={valF} onChange={(e) => setValF(Number(e.target.value))}>{t.heads.map((h) => <option key={h.c} value={h.c}>{h.label}</option>)}</select></label>
        <label className="block w-32">{p({ en: "Summarise by", ur: "Khulasa" })}<select className={input} value={agg} onChange={(e) => setAgg(e.target.value as typeof agg)}><option value="sum">Sum</option><option value="count">Count</option><option value="average">Average</option><option value="max">Max</option><option value="min">Min</option></select></label>
      </div>
      <label className="block">{p({ en: "New sheet name", ur: "Nayi sheet ka naam" })}<input className={input} value={name} onChange={(e) => setName(e.target.value.slice(0, 31))} /></label>
    </Modal>
  );
}

const CHART_TYPES: { v: ChartType; en: string; ur: string; use: { en: string; ur: string } }[] = [
  { v: "column", en: "Column", ur: "Column", use: { en: "Compare a few groups", ur: "Kuch groups ka muqabla" } },
  { v: "bar", en: "Bar", ur: "Bar", use: { en: "Compare groups with long names", ur: "Lambe naam wale groups ka muqabla" } },
  { v: "line", en: "Line", ur: "Line", use: { en: "A trend over time", ur: "Waqt ke saath trend" } },
  { v: "pie", en: "Pie", ur: "Pie", use: { en: "Share of a total (few slices)", ur: "Kul mein hissa (kam hissay)" } },
];

export function ChartDialog({ api, onClose }: { api: WorkbookApi; onClose: () => void }) {
  const { p } = useApp();
  const n = norm(api.sel);
  const g = n.r1 === n.r2 && n.c1 === n.c2 ? currentRegion(api.calc, api.active, api.sel.ar, api.sel.ac) : n;
  const [range, setRange] = useState(`${addr(g.r1, g.c1)}:${addr(g.r2, g.c2)}`);
  const [type, setType] = useState<ChartType>("column");
  const [title, setTitle] = useState("");
  const ok = !!parseRange(range.toUpperCase().replace(/\$/g, ""));
  return (
    <Modal title={p({ en: "Insert chart", ur: "Chart lagayein" })} onClose={onClose} footer={<><button className={ghost} onClick={onClose}>{p({ en: "Cancel", ur: "Cancel" })}</button><button className={primary} disabled={!ok} onClick={() => { api.addChart({ sheet: api.sheet.name, sourceSheet: api.sheet.name, source: range.toUpperCase().replace(/\$/g, ""), type, title: title.trim() }); onClose(); }}>{p({ en: "Insert", ur: "Lagayein" })}</button></>}>
      <label className="block">{p({ en: "Data range (first column = labels, row 1 = headers)", ur: "Data range (pehla column = labels, row 1 = headers)" })}<input className={`${input} font-mono`} value={range} onChange={(e) => setRange(e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-2">
        {CHART_TYPES.map((t) => (
          <button key={t.v} onClick={() => setType(t.v)} className={`rounded-lg border p-2 text-left ${type === t.v ? "border-emerald-600 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}>
            <div className="font-medium">{p(t)}</div>
            <div className="text-[11px] text-slate-500">{p(t.use)}</div>
          </button>
        ))}
      </div>
      <label className="block">{p({ en: "Title", ur: "Title" })}<input className={input} placeholder={p({ en: "e.g. Revenue by branch, Jul–Dec", ur: "jaise Revenue by branch, Jul–Dec" })} value={title} onChange={(e) => setTitle(e.target.value.slice(0, 80))} /></label>
      <p className="text-[12px] text-slate-500">{p({ en: "Don't include total rows: they'd look like another group.", ur: "Total rows shamil na karein: woh ek aur group lagengi." })}</p>
    </Modal>
  );
}
