"use client";
// The Excel Analytics Lab's own full-width workspace (no SkillSathi sidebar), like a desktop
// spreadsheet app, with the learner's XP and a way back to the course.
import type { ReactNode } from "react";
import { Footer } from "../Footer";
import { GlobalNav } from "../nav/GlobalNav";
import { SathiPanel } from "../sathi/SathiPanel";
import { EXCEL_COURSE } from "@content/excel-lab";
import { LabBar } from "../ds/LabBar";
import { AmbientSkills } from "../ds/ambient";
import { useApp } from "../AppProvider";

export function ExcelShell({ children }: { children: ReactNode }) {
  const { p } = useApp();
  return (
    <div className="flex min-h-screen flex-col text-slate-900" data-course="excel">
      <GlobalNav />
      <LabBar
        width={1500}
        course="excel"
        title={<><span className="sm:hidden">{p({ en: "Excel Lab", ur: "Excel Lab" })}</span><span className="hidden sm:inline">{p({ en: "Excel Practicing Lab", ur: "Excel Practicing Lab" })}</span></>}
        titleHref="/excel-lab"
        titleTestId="excel-lab-title"
        links={[
          { href: "/excel-lab", label: p({ en: "Exercises", ur: "Exercises" }), icon: "sheet", exact: true },
          { href: `/learn/${EXCEL_COURSE}`, label: p({ en: "Excel lessons", ur: "Excel lessons" }), icon: "book" },
          { href: "/excel-lab/daily", label: p({ en: "Daily", ur: "Daily" }), icon: "calendar" },
          { href: "/excel-lab/sandbox", label: p({ en: "Sandbox", ur: "Sandbox" }), icon: "grid" },
        ]}
      />
      <main id="main" tabIndex={-1} className="relative z-[1] mx-auto w-full flex-1 max-w-[1500px] px-3 py-4 sm:px-5">{children}</main>
      <Footer />
      <AmbientSkills course="excel" max={2} opacity={0.28} />
      <SathiPanel />
    </div>
  );
}
