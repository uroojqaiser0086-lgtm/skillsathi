"use client";
// The Excel Analytics Lab's own full-width workspace (no SkillSathi sidebar), like a desktop
// spreadsheet app, with the learner's XP and a way back to the course.
import Link from "next/link";
import type { ReactNode } from "react";
import { BookOpen, CalendarDays, Grid3x3, Sheet } from "lucide-react";
import { GlobalNav } from "../nav/GlobalNav";
import { SathiPanel } from "../sathi/SathiPanel";
import { EXCEL_COURSE } from "@content/excel-lab";
import { LangToggle } from "../LangToggle";
import { useApp } from "../AppProvider";

export function ExcelShell({ children }: { children: ReactNode }) {
  const { p } = useApp();
  return (
    <div className="min-h-screen bg-[#f5f7f4] text-slate-900">
      <GlobalNav />
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-10 max-w-[1500px] flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1 text-sm sm:px-5">
          <Link href="/excel-lab" className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-bold text-emerald-800" data-testid="excel-lab-title">
            <Sheet className="h-4 w-4 shrink-0" aria-hidden />
            <span className="sm:hidden">{p({ en: "Excel Lab", ur: "Excel Lab" })}</span>
            <span className="hidden sm:inline">{p({ en: "Excel Practicing Lab", ur: "Excel Practicing Lab" })}</span>
          </Link>
          <nav className="ml-auto flex shrink-0 items-center gap-1">
            <Link href={`/learn/${EXCEL_COURSE}`} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-600 hover:bg-slate-100"><BookOpen className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{p({ en: "Excel lessons", ur: "Excel lessons" })}</span></Link>
            <Link href="/excel-lab/daily" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-600 hover:bg-slate-100"><CalendarDays className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{p({ en: "Daily", ur: "Daily" })}</span></Link>
            <Link href="/excel-lab/sandbox" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-600 hover:bg-slate-100"><Grid3x3 className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{p({ en: "Sandbox", ur: "Sandbox" })}</span></Link>
            <LangToggle compact />
          </nav>
        </div>
      </div>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1500px] px-3 py-4 sm:px-5">{children}</main>
      <SathiPanel />
    </div>
  );
}
