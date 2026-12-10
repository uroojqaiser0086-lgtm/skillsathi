"use client";
// The Excel Analytics Lab's own full-width workspace (no SkillSathi sidebar), like a desktop
// spreadsheet app, with the learner's XP and a way back to the course.
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, LayoutDashboard, Sheet, Zap } from "lucide-react";
import { EXCEL_COURSE } from "@content/excel-lab";
import { Logo } from "../Logo";
import { LangToggle } from "../LangToggle";
import { useApp } from "../AppProvider";

export function ExcelShell({ children }: { children: ReactNode }) {
  const { p, stats } = useApp();
  return (
    <div className="min-h-screen bg-[#f5f7f4] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-3 px-3 sm:px-5">
          <Logo href="/dashboard" />
          <span className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden />
          <Link href="/excel-lab" className="flex items-center gap-1.5 text-sm font-bold text-emerald-800">
            <Sheet className="h-4 w-4" aria-hidden /> {p({ en: "Excel Analytics Lab", ur: "Excel Analytics Lab" })}
          </Link>
          <nav className="ml-auto flex items-center gap-1 text-sm">
            <Link href={`/learn/${EXCEL_COURSE}`} className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 md:inline-flex"><ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Excel course", ur: "Excel course" })}</Link>
            <Link href="/dashboard" className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 md:inline-flex"><LayoutDashboard className="h-4 w-4" aria-hidden /> {p({ en: "Home", ur: "Home" })}</Link>
            <LangToggle compact />
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-800 ring-1 ring-amber-200" title="XP" data-testid="xl-xp"><Zap className="h-4 w-4" aria-hidden /> {stats?.totalXp ?? 0}</span>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] px-3 py-4 sm:px-5">{children}</main>
    </div>
  );
}
