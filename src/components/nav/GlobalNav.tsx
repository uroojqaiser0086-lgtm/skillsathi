"use client";
// One sticky top bar on every signed-in page (home, courses, all labs). Compact (56px) so the
// Excel grid, design canvas and ads simulator keep their working space. Desktop shows the main
// destinations inline; smaller screens get a menu. Right side: Ask Sathi, light/dark, XP and
// streak, and the profile menu.
import Link from "next/link";
import { AnnouncementBar, SuspendedNotice } from "./AnnouncementBar";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BarChart3, BookOpen, Briefcase, CalendarClock, ChevronDown, Dumbbell, FolderKanban, History, Home, LogOut, Megaphone, Menu, Moon, Palette, Settings, ShieldCheck, Sheet, Sparkles, Sun, Trophy, User, X, Award } from "lucide-react";
import type { Bi } from "@/lib/types";
import { useApp } from "../AppProvider";
import { Avatar } from "../brand/Avatar";
import { Logo } from "../Logo";
import { XpStreak } from "../XpStreak";
import { GoBack, useNavStack } from "./GoBack";
import { openSathi } from "./sathiBus";

type Item = { href: string; label: Bi; icon: typeof Home; match?: string[] };
export const MAIN_NAV: Item[] = [
  { href: "/dashboard", label: { en: "Home", ur: "Home" }, icon: Home },
  { href: "/learn", label: { en: "Courses", ur: "Courses" }, icon: BookOpen },
  { href: "/excel-lab", label: { en: "Excel Lab", ur: "Excel Lab" }, icon: Sheet },
  { href: "/design-lab", label: { en: "Design Studio", ur: "Design Studio" }, icon: Palette },
  { href: "/marketing-studio", label: { en: "Marketing Lab", ur: "Marketing Lab" }, icon: Megaphone, match: ["/daily/marketing"] },
  { href: "/freelance", label: { en: "Freelancing Lab", ur: "Freelancing Lab" }, icon: Briefcase, match: ["/freelance-practice", "/daily/freelance"] },
  { href: "/projects", label: { en: "Projects", ur: "Projects" }, icon: FolderKanban },
  { href: "/weekly", label: { en: "Weekly", ur: "Hafta war" }, icon: CalendarClock },
  { href: "/portfolio", label: { en: "Portfolio", ur: "Portfolio" }, icon: Award, match: ["/p/"] },
];
const MORE: Item[] = [
  { href: "/progress", label: { en: "Progress", ur: "Progress" }, icon: BarChart3 },
  { href: "/history", label: { en: "History", ur: "History" }, icon: History },
  { href: "/gym", label: { en: "Mistake Gym", ur: "Mistake Gym" }, icon: Dumbbell },
  { href: "/leaderboard", label: { en: "League", ur: "League" }, icon: Trophy },
];

export function isActive(path: string, it: Item) {
  return path === it.href || path.startsWith(it.href + "/") || (it.match ?? []).some((m) => path.startsWith(m));
}

export function GlobalNav() {
  const { p, profile, signOut, appearance, setAppearance, adminPreview } = useApp();
  const path = usePathname() ?? "/";
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isHome = path === "/dashboard";
  useNavStack();

  useEffect(() => {
    setMenu(false);
    setDrawer(false);
  }, [path]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const dark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const toggleMode = () => setAppearance({ mode: dark ? "light" : "dark" });
  async function logout() {
    await signOut();
    router.replace("/login");
  }
  const link = (it: Item, compact = false) => {
    const on = isActive(path, it);
    const Icon = it.icon;
    return (
      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} className={`focus-ring relative inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13.5px] font-semibold transition ${on ? "bg-jade-50 text-jade-700" : "text-muted hover:bg-sand hover:text-ink"}`} data-testid={`gnav-${it.href.slice(1) || "home"}`}>
        <Icon className="h-4 w-4" aria-hidden />
        <span className={compact ? "hidden 2xl:inline" : ""}>{p(it.label)}</span>
        <span className={compact ? "2xl:hidden sr-only" : "sr-only"}>{p(it.label)}</span>
      </Link>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80" data-testid="global-nav">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-2 px-3 sm:px-4">
          {!isHome && <GoBack />}
          <Logo href="/dashboard" compact />
          {adminPreview && <span className="hidden rounded-md bg-gold-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gold-700 md:inline" title={p({ en: "Admin Preview Mode: everything unlocked, no XP or certificates", ur: "Admin Preview: sab khula, XP ya certificate nahi" })}>{p({ en: "Admin preview", ur: "Admin preview" })}</span>}

          <nav className="ml-2 hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto xl:flex" aria-label={p({ en: "Main", ur: "Main" })}>
            {MAIN_NAV.map((it) => link(it))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={() => openSathi()} className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-iris-50 px-2.5 py-1.5 text-[13.5px] font-bold text-iris-700 hover:bg-iris-100" data-testid="gnav-ask-sathi">
              <Sparkles className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</span>
            </button>
            <button type="button" onClick={toggleMode} className="focus-ring rounded-lg p-2 text-muted hover:bg-sand hover:text-ink" aria-label={dark ? p({ en: "Switch to light mode", ur: "Roshan mode" }) : p({ en: "Switch to dark mode", ur: "Andhera mode" })} title={appearance.mode === "system" ? p({ en: "Following your system setting", ur: "System ke mutabiq" }) : undefined} data-testid="gnav-mode">
              {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
            </button>
            <div className="hidden md:block xl:hidden 2xl:block">
              <XpStreak />
            </div>
            <div className="relative" ref={menuRef}>
              <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu" aria-label={p({ en: "Account menu", ur: "Account menu" })} className="focus-ring flex items-center gap-1 rounded-full p-0.5 pr-1.5 hover:bg-sand" data-testid="gnav-profile">
                <Avatar config={profile?.preferences?.avatar} size={34} label={p({ en: "Your avatar", ur: "Aap ka avatar" })} />
                <ChevronDown className="hidden h-4 w-4 text-muted sm:block" aria-hidden />
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 top-12 w-60 overflow-hidden rounded-2xl border border-line bg-white py-1.5 shadow-xl">
                  <div className="border-b border-line px-4 pb-2 pt-1">
                    <p className="truncate font-bold">{profile?.fullName || "SkillSathi"}</p>
                    <p className="truncate text-xs text-muted">{profile?.email}</p>
                  </div>
                  {[{ href: "/profile", label: { en: "Profile", ur: "Profile" }, icon: User }, { href: "/settings", label: { en: "Settings", ur: "Settings" }, icon: Settings }, ...MORE, ...(profile?.isAdmin ? [{ href: "/admin", label: { en: "Admin dashboard", ur: "Admin dashboard" }, icon: ShieldCheck }] : [])].map((it) => (
                    <Link key={it.href} href={it.href} role="menuitem" className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold hover:bg-sand">
                      <it.icon className="h-4 w-4 text-muted" aria-hidden /> {p(it.label)}
                    </Link>
                  ))}
                  <button type="button" role="menuitem" onClick={logout} className="flex w-full items-center gap-2.5 border-t border-line px-4 py-2 text-sm font-semibold hover:bg-sand">
                    <LogOut className="h-4 w-4 text-muted" aria-hidden /> {p({ en: "Log out", ur: "Log out" })}
                  </button>
                </div>
              )}
            </div>
            <button type="button" className="focus-ring rounded-lg p-2 text-ink hover:bg-sand xl:hidden" onClick={() => setDrawer(true)} aria-label={p({ en: "Open menu", ur: "Menu kholein" })} aria-expanded={drawer} data-testid="gnav-menu">
              <Menu className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
        {/* phones and tablets: main destinations as a scrollable strip, always one tap away */}
        <nav className="flex gap-1 overflow-x-auto border-t border-line px-2 py-1.5 xl:hidden [&::-webkit-scrollbar]:hidden" aria-label={p({ en: "Main (scroll)", ur: "Main" })}>
          {MAIN_NAV.map((it) => {
            const on = isActive(path, it);
            return (
              <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${on ? "bg-jade-600 text-white" : "bg-sand text-ink"}`}>
                <it.icon className="h-3.5 w-3.5" aria-hidden /> {p(it.label)}
              </Link>
            );
          })}
        </nav>
      </header>
      <AnnouncementBar />
      <SuspendedNotice />

      {drawer && (
        <div className="fixed inset-0 z-[60] xl:hidden" role="dialog" aria-modal="true" aria-label={p({ en: "Menu", ur: "Menu" })}>
          <button className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} aria-label={p({ en: "Close menu", ur: "Menu band karein" })} />
          <div className="absolute right-0 top-0 flex h-full w-80 max-w-[85vw] flex-col gap-1 overflow-y-auto bg-white p-4 shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <Logo href="/dashboard" />
              <button onClick={() => setDrawer(false)} className="rounded-lg p-2 hover:bg-sand" aria-label={p({ en: "Close menu", ur: "Menu band karein" })}><X className="h-5 w-5" aria-hidden /></button>
            </div>
            <div className="mb-2 md:hidden"><XpStreak /></div>
            {MAIN_NAV.map((it) => (
              <Link key={it.href} href={it.href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold ${isActive(path, it) ? "bg-jade-50 text-jade-700" : "hover:bg-sand"}`}>
                <it.icon className="h-5 w-5" aria-hidden /> {p(it.label)}
              </Link>
            ))}
            <hr className="my-2 border-line" />
            {MORE.map((it) => (
              <Link key={it.href} href={it.href} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-sand">
                <it.icon className="h-4 w-4" aria-hidden /> {p(it.label)}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
