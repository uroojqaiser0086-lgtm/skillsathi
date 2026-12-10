"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Award, BarChart3, BookOpen, Dumbbell, History, Home, LogOut, ShieldCheck, Trophy, User } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { LangToggle } from "./LangToggle";
import { XpStreak } from "./XpStreak";
import { useApp } from "./AppProvider";
import type { DictKey } from "@/lib/i18n";

const NAV: { href: string; key: DictKey; icon: typeof Home }[] = [
  { href: "/dashboard", key: "navDashboard", icon: Home },
  { href: "/learn", key: "navLearn", icon: BookOpen },
  { href: "/progress", key: "navProgress", icon: BarChart3 },
  { href: "/history", key: "navHistory", icon: History },
  { href: "/profile", key: "navProfile", icon: User },
];
// Extra pages in the desktop sidebar; on phones they are reached from the Home screen.
const EXTRA: typeof NAV = [
  { href: "/gym", key: "navGym", icon: Dumbbell },
  { href: "/leaderboard", key: "navLeague", icon: Trophy },
  { href: "/portfolio", key: "navPortfolio", icon: Award },
];

/** Signed-in layout: sidebar on desktop, top bar plus bottom tabs on mobile. */
export function AppShell({ children }: { children: ReactNode }) {
  const { t, profile, signOut } = useApp();
  const path = usePathname();
  const router = useRouter();
  const items = profile?.isAdmin ? [...NAV, { href: "/admin", key: "navAdmin" as DictKey, icon: ShieldCheck }] : NAV;
  const active = (href: string) => path === href || path.startsWith(href + "/");

  async function logout() {
    await signOut();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r-2 border-line bg-white px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo href="/dashboard" />
        </div>
        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Main">
          {[...items.slice(0, 2), ...EXTRA, ...items.slice(2)].map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={active(href) ? "page" : undefined}
              className={`focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition ${
                active(href) ? "bg-jade-50 text-jade-700 ring-2 ring-jade-200" : "text-muted hover:bg-sand hover:text-ink"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {t(key)}
            </Link>
          ))}
        </nav>
        <div className="space-y-3 px-1">
          <LangToggle compact />
          <button onClick={logout} className="focus-ring flex w-full items-center gap-3 rounded-xl px-3 py-2.5 font-semibold text-muted hover:bg-sand hover:text-ink">
            <LogOut className="h-5 w-5" aria-hidden />
            {t("logout")}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b-2 border-line bg-cream/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="lg:hidden">
            <Logo href="/dashboard" />
          </div>
          <div className="hidden text-sm font-semibold text-muted lg:block">{profile ? `${t("hello")}, ${profile.fullName.split(" ")[0]}` : ""}</div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block lg:hidden">
              <LangToggle compact />
            </div>
            <XpStreak />
          </div>
        </header>

        <main className="flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12">{children}</main>
      </div>

      {/* Bottom tabs (mobile) */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t-2 border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ href, key, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold ${active(href) ? "text-jade-600" : "text-muted"}`}
          >
            <Icon className="h-5 w-5" aria-hidden />
            {t(key)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
