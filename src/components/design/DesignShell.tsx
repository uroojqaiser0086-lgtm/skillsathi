"use client";
// The Design Studio's own full-width workspace, like a desktop design app.
import Link from "next/link";
import type { ReactNode } from "react";
import { BookOpen, Brush, CalendarDays, Palette } from "lucide-react";
import { GlobalNav } from "../nav/GlobalNav";
import { SathiPanel } from "../sathi/SathiPanel";
import { DESIGN_COURSE } from "@content/design-lab";
import { LangToggle } from "../LangToggle";
import { useApp } from "../AppProvider";

export function DesignShell({ children, fontVars }: { children: ReactNode; fontVars: string }) {
  const { p } = useApp();
  return (
    <div data-design-fonts className={`min-h-screen bg-[#f6f5fb] text-slate-900 ${fontVars}`}>
      <GlobalNav />
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-10 max-w-[1600px] items-center gap-3 px-3 text-sm sm:px-5">
          <Link href="/design-lab" className="flex items-center gap-1.5 font-bold text-violet-800"><Palette className="h-4 w-4" aria-hidden /> {p({ en: "Canva Design Studio", ur: "Canva Design Studio" })}</Link>
          <nav className="ml-auto flex items-center gap-1">
            <Link href={`/learn/${DESIGN_COURSE}`} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-600 hover:bg-slate-100"><BookOpen className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{p({ en: "Design lessons", ur: "Design lessons" })}</span></Link>
            <Link href="/design-lab/daily" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-600 hover:bg-slate-100"><CalendarDays className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{p({ en: "Daily brief", ur: "Daily brief" })}</span></Link>
            <Link href="/design-lab/studio" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-600 hover:bg-slate-100"><Brush className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{p({ en: "Free studio", ur: "Free studio" })}</span></Link>
            <LangToggle compact />
          </nav>
        </div>
      </div>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1600px] px-3 py-4 sm:px-5">{children}</main>
      <SathiPanel />
    </div>
  );
}
