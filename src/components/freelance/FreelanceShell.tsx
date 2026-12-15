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
    <div className="min-h-screen bg-[#f7f8f6] text-slate-900">
      <GlobalNav />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-4 px-4 sm:px-6">
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/freelance" className="text-sm font-bold text-slate-800">{p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}</Link>
          </div>
          <nav className="ml-2 hidden items-center gap-1 lg:flex" aria-label={p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}>
            {NAV.slice(1).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href, n.exact) ? "page" : undefined}
                className={cx("relative rounded-lg px-3 py-2 text-[15px] font-medium transition", active(n.href, n.exact) ? "text-jade-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900")}
                data-testid={`flnav-${n.href.split("/").pop()}`}
              >
                {p(n.label)}
                {n.href === "/freelance/proposals" && replies > 0 && <span className="ml-1.5 rounded-full bg-jade-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{replies}</span>}
                {active(n.href, n.exact) && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-jade-600" aria-hidden />}
              </Link>
            ))}
          </nav>
          <form onSubmit={search} className="ml-auto hidden max-w-sm flex-1 md:block" role="search">
            <label className="relative block">
              <span className="sr-only">{p({ en: "Search jobs", ur: "Jobs search karein" })}</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={p({ en: "Search jobs", ur: "Jobs search karein" })} className="h-10 w-full rounded-full border border-slate-300 bg-slate-50 pl-9 pr-4 text-sm outline-none focus:border-jade-500 focus:bg-white focus:ring-2 focus:ring-jade-500/20" />
            </label>
          </form>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <button type="button" onClick={() => openSathi()} className="inline-flex h-10 items-center gap-2 rounded-full bg-iris-50 px-3.5 text-sm font-semibold text-iris-700 ring-1 ring-iris-100 transition hover:bg-iris-100" data-testid="sathi-open">
              <Sparkles className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{p({ en: "Freelance mentor", ur: "Freelance mentor" })}</span>
            </button>
            <span className="hidden items-center gap-1 rounded-full bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800 ring-1 ring-amber-200 sm:inline-flex" title="XP" data-testid="fl-xp">
              <Zap className="h-4 w-4" aria-hidden /> {stats?.totalXp ?? 0}
            </span>
            <div className="relative" ref={menuRef}>
              <button type="button" onClick={() => setMenu((m) => !m)} aria-label={p({ en: "Account menu", ur: "Account menu" })} className="flex items-center gap-1 rounded-full p-0.5 hover:bg-slate-100" aria-haspopup="menu" aria-expanded={menu} data-testid="fl-account">
                <Avatar choice={state?.profile?.avatar} name={name} size={36} online />
                <ChevronDown className="hidden h-4 w-4 text-slate-500 sm:block" aria-hidden />
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 top-12 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-xl">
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
        <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-1.5 lg:hidden" aria-label={p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}>
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href, n.exact) ? "page" : undefined}
              className={cx("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold", active(n.href, n.exact) ? "bg-jade-50 text-jade-700" : "text-slate-600")}
            >
              <n.icon className="h-4 w-4" aria-hidden />
              {p(n.label)}
              {n.href === "/freelance/proposals" && replies > 0 && <span className="rounded-full bg-jade-600 px-1.5 text-[10px] font-bold text-white">{replies}</span>}
            </Link>
          ))}
        </nav>
      </header>
      <div className="border-b border-amber-200 bg-amber-50">
        <p className="mx-auto max-w-[1320px] px-4 py-1.5 text-center text-xs text-amber-900 sm:px-6">
          <strong>{p({ en: "Practice simulation.", ur: "Practice simulation." })}</strong>{" "}
          {p({
            en: "Clients, jobs, ratings and payments here are fictional. Nothing is posted to Fiverr or Upwork.",
            ur: "Yahan clients, jobs, ratings aur payments farzi hain. Fiverr ya Upwork par kuch post nahi hota.",
          })}
        </p>
      </div>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1320px] px-4 pb-24 pt-6 sm:px-6 lg:pt-8">{error && !state ? <ErrorBox message={error} onRetry={reload} /> : children}</main>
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
