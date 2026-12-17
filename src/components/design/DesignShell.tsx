"use client";
// The Design Studio's own full-width workspace, like a desktop design app.
import type { ReactNode } from "react";
import { Footer } from "../Footer";
import { GlobalNav } from "../nav/GlobalNav";
import { SathiPanel } from "../sathi/SathiPanel";
import { DESIGN_COURSE } from "@content/design-lab";
import { LabBar } from "../ds/LabBar";
import { AmbientSkills } from "../ds/ambient";
import { useApp } from "../AppProvider";

export function DesignShell({ children, fontVars }: { children: ReactNode; fontVars: string }) {
  const { p } = useApp();
  return (
    <div data-design-fonts data-course="design" className={`flex min-h-screen flex-col text-slate-900 ${fontVars}`}>
      <GlobalNav />
      <LabBar
        course="design"
        title={p({ en: "Canva Design Studio", ur: "Canva Design Studio" })}
        titleHref="/design-lab"
        links={[
          { href: "/design-lab", label: p({ en: "Briefs", ur: "Briefs" }), icon: "palette2", exact: true },
          { href: `/learn/${DESIGN_COURSE}`, label: p({ en: "Design lessons", ur: "Design lessons" }), icon: "book" },
          { href: "/design-lab/daily", label: p({ en: "Daily brief", ur: "Daily brief" }), icon: "calendar" },
          { href: "/design-lab/studio", label: p({ en: "Free studio", ur: "Free studio" }), icon: "wand" },
        ]}
      />
      <main id="main" tabIndex={-1} className="relative z-[1] mx-auto w-full flex-1 max-w-[1600px] px-3 py-4 sm:px-5">{children}</main>
      <Footer />
      <AmbientSkills course="design" max={2} opacity={0.28} />
      <SathiPanel />
    </div>
  );
}
