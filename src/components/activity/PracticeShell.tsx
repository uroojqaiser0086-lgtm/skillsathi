"use client";
// A plain full-width shell for practice areas (Marketing Studio, cross-course projects).
import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { GlobalNav } from "../nav/GlobalNav";
import { SathiPanel } from "../sathi/SathiPanel";
import { LangToggle } from "../LangToggle";
import { useApp } from "../AppProvider";

export function PracticeShell({ children }: { children: ReactNode }) {
  const { p } = useApp();
  const path = usePathname() ?? "";
  const sub = path.startsWith("/marketing-studio") || path.startsWith("/daily/marketing")
    ? { label: { en: "Marketing Lab", ur: "Marketing Lab" }, links: [{ href: "/marketing-studio", en: "Studio", ur: "Studio" }, { href: "/learn/social-media-management/lab", en: "Ads simulator", ur: "Ads simulator" }, { href: "/daily/marketing", en: "Daily drill", ur: "Daily mashq" }, { href: "/learn/social-media-management", en: "Marketing lessons", ur: "Marketing lessons" }] }
    : path.startsWith("/freelance-practice") || path.startsWith("/daily/freelance")
      ? { label: { en: "Freelancing practice", ur: "Freelancing practice" }, links: [{ href: "/freelance-practice", en: "Drills", ur: "Drills" }, { href: "/freelance", en: "Freelancing Lab", ur: "Freelancing Lab" }, { href: "/daily/freelance", en: "Daily drill", ur: "Daily mashq" }, { href: "/learn/freelancing-basics", en: "Freelancing lessons", ur: "Freelancing lessons" }] }
      : { label: { en: "Projects", ur: "Projects" }, links: [{ href: "/projects", en: "Build a Business", ur: "Business banayein" }, { href: "/weekly", en: "Weekly challenge", ur: "Hafta war challenge" }, { href: "/portfolio", en: "Portfolio", ur: "Portfolio" }] };
  return (
    <div className="min-h-screen bg-[#f5f6fa] text-slate-900">
      <GlobalNav />
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-10 max-w-[1400px] items-center gap-2 overflow-x-auto px-3 text-sm sm:px-5">
          <span className="shrink-0 font-bold text-indigo-800">{p(sub.label)}</span>
          <nav className="ml-auto flex shrink-0 items-center gap-1">
            {sub.links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className={`shrink-0 rounded-lg px-2.5 py-1 ${path === l.href ? "bg-indigo-50 font-semibold text-indigo-800" : "text-slate-600 hover:bg-slate-100"}`}>{p({ en: l.en, ur: l.ur })}</Link>
            ))}
            <LangToggle compact />
          </nav>
        </div>
      </div>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1400px] px-3 py-4 sm:px-5">{children}</main>
      <SathiPanel />
    </div>
  );
}
