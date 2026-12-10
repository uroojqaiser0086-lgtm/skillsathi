"use client";
// A plain full-width shell for practice areas (Marketing Studio, cross-course projects).
import Link from "next/link";
import type { ReactNode } from "react";
import { LayoutDashboard, Zap } from "lucide-react";
import { Logo } from "../Logo";
import { LangToggle } from "../LangToggle";
import { useApp } from "../AppProvider";

export function PracticeShell({ children }: { children: ReactNode }) {
  const { p, stats } = useApp();
  return (
    <div className="min-h-screen bg-[#f5f6fa] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-3 sm:px-5">
          <Logo href="/dashboard" />
          <nav className="ml-auto flex items-center gap-1 text-sm">
            <Link href="/marketing-studio" className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100">{p({ en: "Marketing Studio", ur: "Marketing Studio" })}</Link>
            <Link href="/freelance-practice" className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100">{p({ en: "Freelancing practice", ur: "Freelancing practice" })}</Link>
            <Link href="/projects" className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100">{p({ en: "Projects", ur: "Projects" })}</Link>
            <Link href="/weekly" className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100">{p({ en: "Weekly", ur: "Hafta war" })}</Link>
            <Link href="/portfolio" className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100">{p({ en: "Portfolio", ur: "Portfolio" })}</Link>
            <Link href="/dashboard" className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 md:inline-flex"><LayoutDashboard className="h-4 w-4" aria-hidden /> {p({ en: "Home", ur: "Home" })}</Link>
            <LangToggle compact />
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-800 ring-1 ring-amber-200"><Zap className="h-4 w-4" aria-hidden /> {stats?.totalXp ?? 0}</span>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1400px] px-3 py-4 sm:px-5">{children}</main>
    </div>
  );
}
