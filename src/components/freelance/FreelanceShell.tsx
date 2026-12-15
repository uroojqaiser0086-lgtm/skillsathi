"use client";
// The Freelancing Lab's own workspace: a marketplace-style top bar (like Fiverr and Upwork),
// branded SkillSathi, with a clear "simulation" strip. Full width, desktop first.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Briefcase, Handshake, ChevronDown, FileText, LayoutDashboard, LogOut, Search, Sparkles, Store, User, Zap } from "lucide-react";
import { FREELANCE_COURSE } from "@content/freelance";
import { GlobalNav } from "../nav/GlobalNav";
import { LangToggle } from "../LangToggle";
import { useApp } from "../AppProvider";
import { useFreelance } from "./FreelanceProvider";
import { SathiPanel } from "./SathiPanel";
import { SathiPanel as GlobalSathiPanel } from "../sathi/SathiPanel";
import { Avatar, ErrorBox, Toaster, cx } from "./ui";
import { CourseTile, MiniLogos, SimBadge } from "../ds/bits";
import { AmbientSkills } from "../ds/ambient";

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
  const { p, stats, profile: account, signOut } = useApp();
  const { state, now, openSathi, error, reload } = useFreelance();
  const path = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const active = (href: string, exact?: boolean) => (exact ? path === href : path === href || path.startsWith(href + "/"));
  const replies = state?.proposals.filter((x) => x.status === "submitted" && new Date(x.revealAt).getTime() <= now && !seen(x.id)).length ?? 0;
  const name = state?.profile?.displayName || account?.fullName || "";

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setMenu(false);
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [menu]);
  useEffect(() => setMenu(false), [path]);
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
    <div className="min-h-screen text-slate-900" data-course="free">
      <GlobalNav />
      <header className="border-b border-[rgb(122_85_8/.12)] bg-white/85 backdrop-blur dark:bg-[#132223]/90">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-4 px-4 sm:px-6">
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/freelance" className="flex min-h-[44px] items-center gap-2.5 font-display text-[1.05rem] font-bold text-slate-800">
              <CourseTile id="free" size={34} />
              <span className="hidden sm:inline">{p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}</span>
              <span className="hidden items-center gap-1 xl:inline-flex"><MiniLogos keys={["fiverr", "upwork"]} size={20} /></span>
            </Link>
          </div>
          <nav className="ml-2 hidden items-center gap-1 lg:flex" aria-label={p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}>
            {NAV.slice(1).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href, n.exact) ? "page" : undefined}
                className={cx("relative inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-[15px] font-semibold transition", active(n.href, n.exact) ? "text-[var(--ci)]" : "text-slate-600 hover:bg-white hover:text-slate-900")}
                data-testid={`flnav-${n.href.split("/").pop()}`}
              >
                {p(n.label)}
                {n.href === "/freelance/jobs" && <MiniLogos keys={["upwork"]} size={16} />}
                {n.href === "/freelance/gigs" && <MiniLogos keys={["fiverr"]} size={16} />}
                {n.href === "/freelance/proposals" && replies > 0 && <span className="ml-1.5 rounded-full bg-[var(--cc)] px-1.5 py-0.5 text-[10px] font-bold text-white">{replies}</span>}
                {active(n.href, n.exact) && <span className="absolute inset-x-3 -bottom-[9px] h-0.5 rounded-full bg-[var(--cc)]" aria-hidden />}
              </Link>
            ))}
          </nav>
          <form onSubmit={search} className="ml-auto hidden max-w-sm flex-1 md:block" role="search">
            <label className="relative block">
              <span className="sr-only">{p({ en: "Search jobs", ur: "Jobs search karein" })}</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={p({ en: "Search jobs", ur: "Jobs search karein" })} className="h-11 w-full rounded-full border border-[rgb(122_85_8/.24)] bg-white pl-9 pr-4 text-base outline-none focus:border-[var(--cc)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--cc)_20%,transparent)] sm:text-sm" />
            </label>
          </form>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <button type="button" onClick={() => openSathi()} className="btn btn-sm !min-h-[40px] !bg-[var(--cc)] !text-white" data-testid="sathi-open">
              <Sparkles className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{p({ en: "Freelance mentor", ur: "Freelance mentor" })}</span>
            </button>
            <span className="ss-xp !hidden sm:!inline-flex" title="XP" data-testid="fl-xp">
              <Zap className="h-4 w-4" aria-hidden /> {stats?.totalXp ?? 0}
            </span>
            <div className="relative" ref={menuRef}>
              <button type="button" onClick={() => setMenu((m) => !m)} aria-label={p({ en: "Account menu", ur: "Account menu" })} className="flex min-h-[44px] items-center gap-1 rounded-full p-0.5 hover:bg-white" aria-haspopup="menu" aria-expanded={menu} data-testid="fl-account">
                <Avatar choice={state?.profile?.avatar} name={name} size={36} online />
                <ChevronDown className="hidden h-4 w-4 text-slate-500 sm:block" aria-hidden />
              </button>
              {menu && (
                <div role="menu" className="ss-dropdown right-0 !top-12 w-64 !min-w-0 !p-0 py-2">
                  <div className="flex items-center gap-3 px-4 py-2">
                    <Avatar choice={state?.profile?.avatar} name={name} size={40} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{name}</p>
                      <p className="truncate text-xs text-slate-500">{state?.profile?.title || p({ en: "Freelancer (practice)", ur: "Freelancer (practice)" })}</p>
                    </div>
                  </div>
                  <hr className="my-2 border-slate-100" />
                  <MenuLink href="/freelance/profile" icon={User} text={p({ en: "Your profile", ur: "Aap ki profile" })} />
                  <MenuLink href={`/learn/${FREELANCE_COURSE}`} icon={ArrowLeft} text={p({ en: "Back to the Freelancing course", ur: "Freelancing course par wapas" })} />
                  <MenuLink href="/dashboard" icon={LayoutDashboard} text={p({ en: "SkillSathi home", ur: "SkillSathi home" })} />
                  <div className="px-4 py-2">
                    <LangToggle compact />
                  </div>
                  <hr className="my-2 border-slate-100" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      await signOut();
                      router.replace("/login");
                    }}
                    className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden /> {p({ en: "Log out", ur: "Log out" })}
                  </button>
                </div>
              )}
            </div>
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
      <main id="main" tabIndex={-1} className="relative z-[1] mx-auto max-w-[1320px] px-4 pb-24 pt-6 sm:px-6 lg:pt-8">{error && !state ? <ErrorBox message={error} onRetry={reload} /> : children}</main>
      <SathiPanel />
      <GlobalSathiPanel />
      <Toaster />
    </div>
  );
}

function MenuLink({ href, icon: Icon, text }: { href: string; icon: typeof User; text: string }) {
  return (
    <Link role="menuitem" href={href} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
      <Icon className="h-4 w-4" aria-hidden /> {text}
    </Link>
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
