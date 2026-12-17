"use client";
// A plain full-width shell for practice areas (Marketing Studio, cross-course projects).
import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Footer } from "../Footer";
import { GlobalNav } from "../nav/GlobalNav";
import { SathiPanel } from "../sathi/SathiPanel";
import { LangToggle } from "../LangToggle";
import { LabBar } from "../ds/LabBar";
import { AmbientSkills } from "../ds/ambient";
import { Ic } from "../ds/Icon";
import { useApp } from "../AppProvider";

export function PracticeShell({ children }: { children: ReactNode }) {
  const { p } = useApp();
  const path = usePathname() ?? "";
  const sub = path.startsWith("/marketing-studio") || path.startsWith("/daily/marketing")
    ? { label: { en: "Marketing Lab", ur: "Marketing Lab" }, links: [{ href: "/marketing-studio", en: "Studio", ur: "Studio" }, { href: "/learn/social-media-management/lab", en: "Ads simulator", ur: "Ads simulator" }, { href: "/daily/marketing", en: "Daily drill", ur: "Daily mashq" }, { href: "/learn/social-media-management", en: "Marketing lessons", ur: "Marketing lessons" }] }
    : path.startsWith("/freelance-practice") || path.startsWith("/daily/freelance")
      ? { label: { en: "Freelancing practice", ur: "Freelancing practice" }, links: [{ href: "/freelance-practice", en: "Drills", ur: "Drills" }, { href: "/freelance", en: "Freelancing Lab", ur: "Freelancing Lab" }, { href: "/daily/freelance", en: "Daily drill", ur: "Daily mashq" }, { href: "/learn/freelancing-basics", en: "Freelancing lessons", ur: "Freelancing lessons" }] }
      : { label: { en: "Projects", ur: "Projects" }, links: [{ href: "/projects", en: "Build a Business", ur: "Business banayein" }, { href: "/weekly", en: "Weekly challenge", ur: "Hafta war challenge" }, { href: "/portfolio", en: "Portfolio", ur: "Portfolio" }] };
  const course = path.startsWith("/marketing-studio") || path.startsWith("/daily/marketing") ? "social" : path.startsWith("/freelance-practice") || path.startsWith("/daily/freelance") ? "free" : null;
  return (
    <div className="flex min-h-screen flex-col text-slate-900" data-course={course ?? undefined}>
      <GlobalNav />
      {course ? (
        <LabBar width={1400} course={course} title={p(sub.label)} titleHref={sub.links[0].href} sim={course === "social"} links={sub.links.map((l) => ({ href: l.href, label: p({ en: l.en, ur: l.ur }), exact: true }))} />
      ) : (
        <div className="border-b border-[rgb(122_85_8/.12)] bg-white/80 backdrop-blur dark:bg-[#132223]/90">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 px-3 pt-2 sm:px-5">
            <span className="flex min-h-[44px] items-center gap-2 font-display text-[1.05rem] font-bold"><span className="grid h-[34px] w-[34px] place-items-center rounded-[10px] bg-gold-100 text-gold-700"><Ic name="rocket" className="h-[18px] w-[18px]" /></span>{p(sub.label)}</span>
            <span className="ml-auto md:hidden"><LangToggle compact /></span>
          </div>
          <nav className="ss-tabs mx-auto max-w-[1400px] !border-b-0 px-1.5 sm:px-3.5">
            {sub.links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className="focus-ring">{p({ en: l.en, ur: l.ur })}</Link>
            ))}
          </nav>
        </div>
      )}
      <main id="main" tabIndex={-1} className="relative z-[1] mx-auto w-full flex-1 max-w-[1400px] px-3 py-4 sm:px-5">{children}</main>
      <Footer />
      {course && <AmbientSkills course={course} max={2} opacity={0.28} />}
      <SathiPanel />
    </div>
  );
}
