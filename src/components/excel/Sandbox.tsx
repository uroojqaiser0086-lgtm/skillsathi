"use client";
// Free sandbox: a blank workbook (or a practice dataset) where learners can upload their own
// .xlsx or .csv, try any formula, and download the result. Nothing here is graded.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, FilePlus2, Upload } from "lucide-react";
import { makeSheet } from "@/lib/excel/tools";
import { BUSINESSES, transactions } from "@/lib/excel/datasets";
import type { Workbook } from "@/lib/excel/engine";
import { useApp } from "../AppProvider";
import { Spreadsheet } from "./Spreadsheet";
import { useWorkbook } from "./useWorkbook";
import { downloadCsv, downloadXlsx, readUpload } from "./xlsxIO";
import { txnSheet } from "@content/excel-lab/kit";

const KEY = "xl-sandbox";
const blank = (): Workbook => ({ sheets: [makeSheet("Sheet1", [], { header: false, minRows: 60, minCols: 14 })], charts: [] });

export function Sandbox() {
  const { p } = useApp();
  const [initial] = useState<Workbook>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw) as Workbook;
    } catch {
      /* ignore */
    }
    return blank();
  });
  const api = useWorkbook(initial);
  const [toast, setToast] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(api.wb));
      } catch {
        /* storage full */
      }
    }, 700);
    return () => clearTimeout(t);
  }, [api.wb]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const upload = async (f: File | undefined) => {
    if (!f) return;
    const r = await readUpload(f);
    if (typeof r === "string") return setToast(r);
    api.load(r);
    setToast(p({ en: `Opened ${f.name}. Charts and macros from the file aren't imported.`, ur: `${f.name} khul gayi. File ke charts aur macros import nahi hote.` }));
  };
  const sample = () => {
    const biz = BUSINESSES.supermarket;
    const set = transactions(Date.now() % 100000, biz, 60, { months: [9, 10, 11], issues: { duplicates: 2, branchSpelling: 3 } });
    api.load({ sheets: [txnSheet("Orders", set.rows, { revenue: true })], charts: [] });
  };
  const btn = "inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50";
  return (
    <div className="space-y-3 pb-8">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/excel-lab" className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-white"><ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "All exercises", ur: "Tamam exercises" })}</Link>
        <h1 className="text-lg font-extrabold">{p({ en: "Sandbox", ur: "Sandbox" })}</h1>
        <span className="text-sm text-slate-500">{p({ en: "Not graded. Autosaves in this browser.", ur: "Grade nahi hota. Is browser mein khud save hota hai." })}</span>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <input ref={file} type="file" accept=".xlsx,.csv" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          <button className={btn} onClick={() => file.current?.click()} data-testid="xl-upload"><Upload className="h-4 w-4" aria-hidden /> {p({ en: "Upload .xlsx / .csv", ur: ".xlsx / .csv upload" })}</button>
          <button className={btn} onClick={sample}><FilePlus2 className="h-4 w-4" aria-hidden /> {p({ en: "Practice dataset", ur: "Practice dataset" })}</button>
          <button className={btn} onClick={() => { if (window.confirm(p({ en: "Start a blank workbook? The current one will be cleared.", ur: "Khaali workbook shuru karein? Mojooda saaf ho jayegi." }))) api.load(blank()); }}>{p({ en: "New blank", ur: "Naya khaali" })}</button>
          <button className={btn} onClick={() => downloadXlsx(api.wb, "skillsathi-sandbox").catch(() => setToast("Download failed"))}><Download className="h-4 w-4" aria-hidden /> .xlsx</button>
          <button className={btn} onClick={() => downloadCsv(api.wb, api.active, api.sheet.name)}><Download className="h-4 w-4" aria-hidden /> CSV</button>
        </div>
      </div>
      <Spreadsheet api={api} onToast={setToast} />
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg">{toast}</div>}
    </div>
  );
}
