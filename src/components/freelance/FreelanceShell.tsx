"use client";
// The Freelancing Lab's own workspace: under the main SkillSathi top bar (which already has XP and
// the account menu), a simple lab sub-navigation (Find work, My gigs, Proposals, Contracts, Profile,
// Practice, search, Freelance mentor) and a clear "simulation" strip.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Briefcase, Handshake, FileText, LayoutDashboard, Search, Sparkles, Store, User, Zap } from "lucide-react";
import { Footer } from "../Footer";
import { GlobalNav } from "../nav/GlobalNav";
import { useApp } from "../AppProvider";
import { useFreelance } from "./FreelanceProvider";
import { SathiPanel } from "./SathiPanel";
import { SathiPanel as GlobalSathiPanel } from "../sathi/SathiPanel";
import { ErrorBox, Toaster, cx } from "./ui";
import { CourseTile, MiniLogos, SimBadge } from "../ds/bits";
import { AmbientSkills } from "../ds/ambient";
import { SathiMascot } from "../sathi/SathiMascot";

const NAV = [
  { href: "/freelance", label: { en: "Dashboard", ur: "Dashboard" }, icon: LayoutDashboard, exact: true },
  { href: "/freelance/jobs", label: { en: "Find work", ur: "Kaam dhoondein" }, icon: Briefcase },
  { href: "/freelance/gigs", label: { en: "My gigs", ur: "Meri gigs" }, icon: Store },
  { href: "/freelance/proposals", label: { en: "Proposals", ur: "Proposals" }, icon: FileText },
  { href: "/freelance/contracts", label: { en: "Contracts", ur: "Contracts" }, icon: Handshake },
  { href: "/freelance/profile", label: { en: "Profile", ur: "Profile" }, icon: User },
  { href: "/freelance-practice", label: { en: "Practice", ur: "Practice" }, icon: Zap },
];

export function FreelanceShell({ children }: { children: ReactNode }) {
  const { p } = useApp();
  const { state, now, openSathi, error, reload } = useFreelance();
  const path = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const active = (href: string, exact?: boolean) => (exact ? path === href : path === href || path.startsWith(href + "/"));
  const replies = state?.proposals.filter((x) => x.status === "submitted" && new Date(x.revealAt).getTime() <= now && !seen(x.id)).length ?? 0;

  const [, bump] = useState(0);
  useEffect(() => {
    const on = () => bump((n) => n + 1);
    window.addEventListener("fl-seen", on);
    return () => window.removeEventListener("fl-seen", on);
  }, []);

  const search = (e: FormEvent) => {
    e.preventDefault();
    router.push(`/freelance/jobs${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <div className="flex min-h-screen flex-col text-slate-900" data-course="free">
      <GlobalNav />
      <header className="border-b border-[rgb(122_85_8/.12)] bg-white/85 backdrop-blur dark:bg-[#132223]/90">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-4 px-4 sm:px-6 lg:h-[80px]">
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/freelance" className="flex min-h-[44px] items-center gap-2.5 font-display text-[1.05rem] font-bold text-slate-800">
              <CourseTile id="free" size={34} />
              <span className="hidden whitespace-nowrap sm:inline">{p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}</span>
              <span className="hidden items-center gap-1 xl:inline-flex"><MiniLogos keys={["fiverr", "upwork"]} size={20} /></span>
            </Link>
          </div>
          <nav className="ml-2 hidden items-center gap-1 lg:flex" aria-label={p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}>
            {NAV.slice(1).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href, n.exact) ? "page" : undefined}
                className={cx("relative inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-sm xl:px-3 xl:text-[15px] font-semibold transition", active(n.href, n.exact) ? "text-[var(--ci)]" : "text-slate-600 hover:bg-white hover:text-slate-900")}
                data-testid={`flnav-${n.href.split("/").pop()}`}
              >
                {p(n.label)}
                {n.href === "/freelance/jobs" && <span className="hidden xl:inline-flex"><MiniLogos keys={["upwork"]} size={16} /></span>}
                {n.href === "/freelance/gigs" && <span className="hidden xl:inline-flex"><MiniLogos keys={["fiverr"]} size={16} /></span>}
                {n.href === "/freelance/proposals" && replies > 0 && <span className="ml-1.5 rounded-full bg-[var(--cc)] px-1.5 py-0.5 text-[10px] font-bold text-white">{replies}</span>}
                {active(n.href, n.exact) && <span className="absolute inset-x-3 -bottom-[9px] h-0.5 rounded-full bg-[var(--cc)]" aria-hidden />}
              </Link>
            ))}
          </nav>
          <form onSubmit={search} className="ml-auto hidden max-w-sm flex-1 md:block lg:hidden xl:block" role="search">
            <label className="relative block">
              <span className="sr-only">{p({ en: "Search jobs", ur: "Jobs search karein" })}</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={p({ en: "Search jobs", ur: "Jobs search karein" })} className="h-11 w-full rounded-full border border-[rgb(122_85_8/.24)] bg-white pl-9 pr-4 text-base outline-none focus:border-[var(--cc)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--cc)_20%,transparent)] sm:text-sm" />
            </label>
          </form>
          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0 lg:ml-auto xl:ml-0">
            <button type="button" onClick={() => openSathi()} className="btn btn-sm !min-h-[40px] !bg-[var(--cc)] !text-[#fff]" data-testid="sathi-open">
              <Sparkles className="h-4 w-4" aria-hidden />
              <span className="hidden whitespace-nowrap sm:inline">{p({ en: "Freelance mentor", ur: "Freelance mentor" })}</span>
            </button>
            {/* Sathi in the freelancing outfit; reacts to answers (sad on a wrong one, then encouraging) */}
            <span className="hidden h-[72px] w-[72px] shrink-0 xl:block"><SathiMascot course="free" size={72} greet /></span>
          </div>
        </div>
        {/* Phones and tablets: scrollable tab row */}
        <nav className="ss-tabs border-t border-[rgb(122_85_8/.1)] px-1.5 lg:hidden" aria-label={p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}>
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href, n.exact) ? "page" : undefined}
              className="focus-ring"
            >
              <n.icon className="h-4 w-4" aria-hidden />
              {p(n.label)}
              {n.href === "/freelance/proposals" && replies > 0 && <span className="rounded-full bg-[var(--cc)] px-1.5 text-[10px] font-bold text-white">{replies}</span>}
            </Link>
          ))}
        </nav>
      </header>
      <div className="border-b border-[rgb(122_85_8/.12)] bg-[var(--ct)]">
        <p className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-center gap-2 px-4 py-1.5 text-center text-xs text-[var(--ci)] sm:px-6">
          <SimBadge>{p({ en: "Practice simulation", ur: "Practice simulation" })}</SimBadge>
          {p({
            en: "Clients, jobs, ratings and payments here are fictional. Nothing is posted to Fiverr or Upwork.",
            ur: "Yahan clients, jobs, ratings aur payments farzi hain. Fiverr ya Upwork par kuch post nahi hota.",
          })}
        </p>
      </div>
      <AmbientSkills course="free" max={2} opacity={0.28} />
      <main id="main" tabIndex={-1} className="relative z-[1] mx-auto w-full flex-1 max-w-[1320px] px-4 pb-24 pt-6 sm:px-6 lg:pt-8">{error && !state ? <ErrorBox message={error} onRetry={reload} /> : children}</main>
      <Footer />
      <SathiPanel />
      <GlobalSathiPanel />
      <Toaster />
    </div>
  );
}


// Which client replies the learner has opened (per browser), for the "new replies" badge.
const SEEN_KEY = "skillsathi-fl-seen";
export function seen(id: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as string[]).includes(id);
  } catch {
    return false;
  }
}
export function markSeen(id: string) {
  try {
    const list = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as string[];
    if (!list.includes(id)) {
      localStorage.setItem(SEEN_KEY, JSON.stringify([...list, id].slice(-200)));
      window.dispatchEvent(new Event("fl-seen"));
    }
  } catch {}
}
