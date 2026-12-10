"use client";
// The Design Studio's own full-width workspace, like a desktop design app.
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, LayoutDashboard, Palette, Zap } from "lucide-react";
import { DESIGN_COURSE } from "@content/design-lab";
import { Logo } from "../Logo";
import { LangToggle } from "../LangToggle";
import { useApp } from "../AppProvider";

export function DesignShell({ children, fontVars }: { children: ReactNode; fontVars: string }) {
  const { p, stats } = useApp();
  return (
    <div data-design-fonts className={`min-h-screen bg-[#f6f5fb] text-slate-900 ${fontVars}`}>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 sm:px-5">
          <Logo href="/dashboard" />
          <span className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden />
          <Link href="/design-lab" className="flex items-center gap-1.5 text-sm font-bold text-violet-800"><Palette className="h-4 w-4" aria-hidden /> {p({ en: "Design Studio", ur: "Design Studio" })}</Link>
          <nav className="ml-auto flex items-center gap-1 text-sm">
            <Link href={`/learn/${DESIGN_COURSE}`} className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 md:inline-flex"><ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Canva course", ur: "Canva course" })}</Link>
            <Link href="/dashboard" className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 md:inline-flex"><LayoutDashboard className="h-4 w-4" aria-hidden /> {p({ en: "Home", ur: "Home" })}</Link>
            <LangToggle compact />
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-800 ring-1 ring-amber-200"><Zap className="h-4 w-4" aria-hidden /> {stats?.totalXp ?? 0}</span>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1600px] px-3 py-4 sm:px-5">{children}</main>
    </div>
  );
}
