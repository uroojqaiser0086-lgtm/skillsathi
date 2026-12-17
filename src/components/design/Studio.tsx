"use client";
// Free design studio: any size, any brand, no grading. Autosaves in this browser.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, FilePlus2 } from "lucide-react";
import { blankPage, sanitizeProject, SIZES, type Project } from "@/lib/design/model";
import { Portal } from "../ds/Portal";
import { useApp } from "../AppProvider";
import { Editor } from "./Editor";
import { useDesign } from "./useDesign";

const KEY = "ds-studio";
const fresh = (id = "ig-post"): Project => ({ pages: [blankPage(SIZES.find((s) => s.id === id)!, "Page 1")] });

export function Studio() {
  const { p } = useApp();
  const [initial] = useState<Project>(() => {
    try {
      return sanitizeProject(JSON.parse(localStorage.getItem(KEY) ?? "null")) ?? fresh();
    } catch {
      return fresh();
    }
  });
  const api = useDesign(initial);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(api.project));
      } catch {
        setToast(p({ en: "Couldn't autosave: the design is too large for browser storage (remove an uploaded photo).", ur: "Autosave nahi hua: design browser storage ke liye bara hai (koi photo hatayein)." }));
      }
    }, 800);
    return () => clearTimeout(t);
  }, [api.project, p]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <div className="space-y-3 pb-8">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/design-lab" className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-white"><ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "All briefs", ur: "Tamam briefs" })}</Link>
        <h1 className="text-lg font-extrabold">{p({ en: "Free studio", ur: "Free studio" })}</h1>
        <span className="text-sm text-slate-500">{p({ en: "Not graded. Live design checks still help.", ur: "Grade nahi hota. Live design checks phir bhi madad karte hain." })}</span>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <select aria-label={p({ en: "New design size", ur: "Naye design ka size" })} className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm" defaultValue="" onChange={(e) => { if (e.target.value && window.confirm(p({ en: "Start a new design? The current one will be cleared.", ur: "Naya design shuru karein? Mojooda saaf ho jayega." }))) api.load(fresh(e.target.value)); e.target.value = ""; }}>
            <option value="" disabled>{p({ en: "New design…", ur: "Naya design…" })}</option>
            {SIZES.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.w}×{s.h})</option>)}
          </select>
          <FilePlus2 className="hidden" aria-hidden />
        </div>
      </div>
      <Editor api={api} onToast={setToast} title="skillsathi-design" />
      {toast && <Portal><div role="status" className="fixed bottom-20 left-1/2 z-[78] w-max max-w-[92vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg lg:bottom-5">{toast}</div></Portal>}
    </div>
  );
}
