"use client";
// One top bar on every signed-in page (home, courses, all labs), redesigned: frosted cream, the
// Sathi wordmark, the main destinations with icons, a Labs menu, and on the right XP and streak,
// language, motion, light/dark, Ask Sathi and the profile menu. Phones get a compact top bar and a
// bottom tab bar (Home, Courses, My learning, Journey, Labs). Every destination from before is kept.
import Link from "next/link";
import { AnnouncementBar, AnnouncementBell, SuspendedNotice } from "./AnnouncementBar";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Bi } from "@/lib/types";
import { useApp } from "../AppProvider";
import { Avatar } from "../brand/Avatar";
import { Logo } from "../Logo";
import { XpStreak } from "../XpStreak";
import { GoBack, useNavStack } from "./GoBack";
import { openSathi } from "./sathiBus";
import { Ic, type IconName } from "../ds/Icon";
import { CourseTile } from "../ds/bits";
import type { CourseId } from "../ds/course";
import { useMotion } from "../ds/motion";
import { useHeaderFit } from "./useHeaderFit";

type Item = { href: string; label: Bi; icon: IconName; match?: string[]; course?: CourseId; sub?: Bi };
const HOME: Item = { href: "/dashboard", label: { en: "Home", ur: "Home" }, icon: "home" };
const COURSES: Item = { href: "/learn", label: { en: "Courses", ur: "Courses" }, icon: "layers" };
const MY: Item = { href: "/progress", label: { en: "My learning", ur: "Meri learning" }, icon: "learn" };
const JOURNEY: Item = { href: "/journey", label: { en: "Journey", ur: "Safar" }, icon: "journey" };
export const LABS: Item[] = [
  { href: "/excel-lab", label: { en: "Excel Lab", ur: "Excel Lab" }, icon: "sheet", course: "excel", sub: { en: "Spreadsheet practice with auto-checks", ur: "Auto-check ke saath spreadsheet practice" } },
  { href: "/design-lab", label: { en: "Design Studio", ur: "Design Studio" }, icon: "palette2", course: "design", sub: { en: "Canva-style designs and Design check", ur: "Canva jaise designs aur Design check" } },
  { href: "/marketing-studio", label: { en: "Marketing Lab", ur: "Marketing Lab" }, icon: "megaphone", course: "social", match: ["/daily/marketing"], sub: { en: "Simulated ads manager and content", ur: "Simulated ads manager aur content" } },
  { href: "/freelance", label: { en: "Freelancing Lab", ur: "Freelancing Lab" }, icon: "briefcase2", course: "free", match: ["/freelance-practice", "/daily/freelance"], sub: { en: "Gigs, jobs and proposals (simulated)", ur: "Gigs, jobs aur proposals (simulated)" } },
];
const EXTRA: Item[] = [
  { href: "/projects", label: { en: "Projects", ur: "Projects" }, icon: "folder" },
  { href: "/weekly", label: { en: "Weekly", ur: "Hafta war" }, icon: "calendar" },
  { href: "/portfolio", label: { en: "Portfolio", ur: "Portfolio" }, icon: "award", match: ["/p/"] },
];
const MORE: Item[] = [
  { href: "/history", label: { en: "History", ur: "History" }, icon: "history" },
  { href: "/gym", label: { en: "Mistake Gym", ur: "Mistake Gym" }, icon: "dumbbell" },
  { href: "/leaderboard", label: { en: "League", ur: "League" }, icon: "trophy" },
];
/** Kept for anything that still lists the main destinations. */
export const MAIN_NAV: Item[] = [HOME, COURSES, ...LABS, ...EXTRA];

export function isActive(path: string, it: Item) {
  return path === it.href || path.startsWith(it.href + "/") || (it.match ?? []).some((m) => path.startsWith(m));
}
const isLabPath = (path: string) => LABS.some((l) => isActive(path, l));

export function GlobalNav() {
  const { p, lang, setLang, profile, stats, signOut, appearance, setAppearance, adminPreview } = useApp();
  const motion = useMotion();
  const path = usePathname() ?? "/";
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [labs, setLabs] = useState(false);
  const [sheet, setSheet] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const labsRef = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const linksRef = useRef<HTMLElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const isHome = path === "/dashboard";
  useHeaderFit(row, linksRef, tools, `${lang}|${adminPreview}|${isHome}|${motion.reduced}|${String(stats?.totalXp ?? 0).length}|${String(stats?.currentStreak ?? 0).length}`);
  useNavStack();

  useEffect(() => {
    setMenu(false);
    setLabs(false);
    setSheet(false);
  }, [path]);
  useEffect(() => {
    document.body.classList.add("ss-has-tabbar");
    return () => document.body.classList.remove("ss-has-tabbar");
  }, []);
  useEffect(() => {
    if (!menu && !labs && !sheet) return;
    const close = (e: MouseEvent) => {
      if (menu && !menuRef.current?.contains(e.target as Node)) setMenu(false);
      if (labs && !labsRef.current?.contains(e.target as Node)) setLabs(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(false);
      setLabs(false);
      setSheet(false);
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [menu, labs, sheet]);

  const dark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const toggleMode = () => setAppearance({ mode: dark ? "light" : "dark" });
  async function logout() {
    await signOut();
    router.replace("/login");
  }
  const navLink = (it: Item) => {
    const on = isActive(path, it);
    return (
      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} aria-label={p(it.label)} title={p(it.label)} className="ss-navlink focus-ring" data-testid={`gnav-${it.href.slice(1) || "home"}`}>
        <Ic name={it.icon} />
        <span>{p(it.label)}</span>
      </Link>
    );
  };
  const labsOn = isLabPath(path);
  const profileItems: Item[] = [
    { href: "/profile", label: { en: "Profile", ur: "Profile" }, icon: "user" },
    { href: "/settings", label: { en: "Settings", ur: "Settings" }, icon: "settings" },
    { href: "/progress", label: { en: "Progress", ur: "Progress" }, icon: "chart" },
    ...MORE,
    ...(profile?.isAdmin ? [{ href: "/admin", label: { en: "Admin dashboard", ur: "Admin dashboard" }, icon: "shield" as IconName }] : []),
  ];

  return (
    <>
      <header className="ss-topbar" data-testid="global-nav">
        <div ref={row} data-fit="2" className="ss-toprow mx-auto flex h-16 max-w-[1600px] items-center gap-2 px-3 sm:px-5">
          {!isHome && <GoBack />}
          <Logo href="/dashboard" compact />
          {adminPreview && <span data-testid="admin-badge" className="hidden shrink-0 whitespace-nowrap rounded-md bg-gold-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gold-700 md:inline" title={p({ en: "Admin Preview Mode: everything unlocked, no XP or certificates", ur: "Admin Preview: sab khula, XP ya certificate nahi" })}>{p({ en: "Admin", ur: "Admin" })}<span className="ss-badge-long"> {p({ en: "preview", ur: "preview" })}</span></span>}

          <nav ref={linksRef} className="ml-2 hidden shrink-0 items-center gap-0.5 lg:flex" aria-label={p({ en: "Main", ur: "Main" })}>
            {[HOME, COURSES, MY, JOURNEY].map(navLink)}
            <div className="relative" ref={labsRef}>
              <button type="button" className="ss-navlink focus-ring" aria-expanded={labs} aria-haspopup="true" aria-current={labsOn ? "page" : undefined} aria-label={p({ en: "Labs", ur: "Labs" })} title={p({ en: "Labs", ur: "Labs" })} onClick={() => setLabs((v) => !v)} data-testid="gnav-labs">
                <Ic name="labs" />
                <span>{p({ en: "Labs", ur: "Labs" })}</span>
                <Ic name="chevDown" className="!h-3.5 !w-3.5" />
              </button>
              {labs && (
                <div className="ss-dropdown left-0" role="menu">
                  {LABS.map((it) => (
                    <Link key={it.href} href={it.href} role="menuitem" data-testid={`gnav-${it.href.slice(1)}`}>
                      <CourseTile id={it.course!} size={36} />
                      <span>
                        <b className="text-sm">{p(it.label)}</b>
                        <small>{p(it.sub!)}</small>
                      </span>
                    </Link>
                  ))}
                  <div className="my-1 border-t border-line" />
                  {EXTRA.slice(0, 2).map((it) => (
                    <Link key={it.href} href={it.href} role="menuitem" data-testid={`gnav-${it.href.slice(1)}`}>
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-sand text-jade-700"><Ic name={it.icon} className="h-[18px] w-[18px]" /></span>
                      <b className="text-sm">{p(it.label)}</b>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            {navLink(EXTRA[2])}
          </nav>

          <div ref={tools} className="ml-auto flex shrink-0 items-center gap-1.5">
            <XpStreak />
            <button type="button" onClick={() => setLang(lang === "en" ? "ur" : "en")} className="ss-wide ss-iconbtn focus-ring font-mono text-[12px] font-bold" aria-label={p({ en: "Switch to Roman Urdu", ur: "Switch to English" })} title={p({ en: "Language: English", ur: "Zubaan: Roman Urdu" })} data-testid="gnav-lang">
              {lang === "en" ? "EN" : "UR"}
            </button>
            <button type="button" onClick={motion.toggle} aria-pressed={motion.reduced} className={`ss-wide ss-motionbtn focus-ring ss-iconbtn ${motion.reduced ? "is-off" : ""}`} aria-label={motion.reduced ? p({ en: "Motion off. Turn motion back on", ur: "Motion band. Wapas on karein" }) : p({ en: "Reduce motion", ur: "Motion kam karein" })} title={motion.reduced ? p({ en: "Motion off (click to turn on)", ur: "Motion band (on karne ke liye click)" }) : p({ en: "Reduce motion", ur: "Motion kam karein" })} data-testid="gnav-motion">
              <Ic name="wave" />
              {motion.reduced && <span className="whitespace-nowrap text-[12px] font-bold">{p({ en: "Motion off", ur: "Motion band" })}</span>}
            </button>
            <button type="button" onClick={toggleMode} className="ss-iconbtn focus-ring max-[400px]:hidden" aria-label={dark ? p({ en: "Switch to light mode", ur: "Roshan mode" }) : p({ en: "Switch to dark mode", ur: "Andhera mode" })} title={appearance.mode === "system" ? p({ en: "Following your system setting", ur: "System ke mutabiq" }) : undefined} data-testid="gnav-mode">
              <Ic name={dark ? "sun" : "moon"} />
            </button>
            <AnnouncementBell />
            <button type="button" onClick={() => openSathi()} className="btn btn-primary btn-sm !min-h-[40px] !px-3" data-testid="gnav-ask-sathi">
              <Ic name="chat" className="h-4 w-4" /> <span className="hidden sm:inline">{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</span>
              <span className="sr-only sm:hidden">{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</span>
            </button>
            <div className="relative" ref={menuRef}>
              <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu" aria-label={p({ en: "Account menu", ur: "Account menu" })} className="focus-ring flex min-h-[44px] items-center gap-1 rounded-full p-0.5 pr-1.5 hover:bg-white/60" data-testid="gnav-profile">
                <Avatar config={profile?.preferences?.avatar} size={34} label={p({ en: "Your avatar", ur: "Aap ka avatar" })} />
                <Ic name="chevDown" className="hidden h-4 w-4 text-muted sm:block" />
              </button>
              {menu && (
                <div role="menu" className="ss-dropdown right-0 !min-w-[240px] !p-1.5">
                  <div className="border-b border-line px-3 pb-2 pt-1">
                    <p className="truncate font-bold">{profile?.fullName || "SkillSathi"}</p>
                    <p className="truncate text-xs text-muted">{profile?.email}</p>
                  </div>
                  {profileItems.map((it) => (
                    <Link key={it.href} href={it.href} role="menuitem" className="!gap-2.5 !py-2 text-sm font-semibold">
                      <Ic name={it.icon} className="h-4 w-4 text-muted" /> {p(it.label)}
                    </Link>
                  ))}
                  <div className="flex gap-1.5 border-t border-line px-2 py-2 ss-narrow">
                    <button type="button" onClick={() => setLang(lang === "en" ? "ur" : "en")} className="ss-chip !min-h-[40px] flex-1 justify-center" data-testid="gnav-lang-m">
                      {lang === "en" ? "Roman Urdu" : "English"}
                    </button>
                    <button type="button" onClick={toggleMode} className="ss-chip !min-h-[40px] justify-center min-[401px]:hidden" aria-label={dark ? p({ en: "Switch to light mode", ur: "Roshan mode" }) : p({ en: "Switch to dark mode", ur: "Andhera mode" })}>
                      <Ic name={dark ? "sun" : "moon"} className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={motion.toggle} aria-pressed={motion.reduced} className={`ss-chip !min-h-[40px] flex-1 justify-center ${motion.reduced ? "!border-gold-400 font-bold !text-ink" : ""}`} title={p({ en: "Reduce motion", ur: "Motion kam karein" })}>
                      <Ic name="wave" className="h-4 w-4" /> {motion.reduced ? p({ en: "Motion off", ur: "Motion band" }) : p({ en: "Reduce motion", ur: "Motion kam karein" })}
                    </button>
                  </div>
                  <button type="button" role="menuitem" onClick={logout} className="flex w-full items-center gap-2.5 border-t border-line px-3 py-2.5 text-sm font-semibold hover:bg-sand">
                    <Ic name="logout" className="h-4 w-4 text-muted" /> {p({ en: "Log out", ur: "Log out" })}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <AnnouncementBar />
      <SuspendedNotice />

      {/* phones and tablets: bottom tab bar */}
      <nav className="ss-tabbar" aria-label={p({ en: "Main", ur: "Main" })}>
        {[HOME, COURSES, MY, JOURNEY].map((it) => (
          <Link key={it.href} href={it.href} aria-current={isActive(path, it) ? "page" : undefined}>
            <Ic name={it.icon} />
            <span>{p(it.label)}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setSheet(true)} aria-expanded={sheet} aria-current={labsOn ? "page" : undefined} data-testid="gnav-menu">
          <Ic name="labs" />
          <span>{p({ en: "Labs", ur: "Labs" })}</span>
        </button>
      </nav>
      {sheet && (
        <>
          <button className="ss-sheet-scrim" onClick={() => setSheet(false)} aria-label={p({ en: "Close menu", ur: "Menu band karein" })} />
          <div className="ss-sheet lg:hidden" role="dialog" aria-modal="true" aria-label={p({ en: "Labs and more", ur: "Labs aur mazeed" })}>
            <p className="eyebrow mb-2 px-1">{p({ en: "Labs", ur: "Labs" })}</p>
            <div className="grid gap-1">
              {LABS.map((it) => (
                <Link key={it.href} href={it.href} className="flex min-h-[52px] items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-sand" aria-current={isActive(path, it) ? "page" : undefined}>
                  <CourseTile id={it.course!} size={38} />
                  <span className="min-w-0">
                    <b className="block text-sm">{p(it.label)}</b>
                    <small className="block truncate text-xs text-muted">{p(it.sub!)}</small>
                  </span>
                </Link>
              ))}
            </div>
            <p className="eyebrow mb-2 mt-4 px-1">{p({ en: "More", ur: "Mazeed" })}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[...EXTRA, ...MORE].map((it) => (
                <Link key={it.href} href={it.href} className="flex min-h-[48px] items-center gap-2.5 rounded-xl border border-line px-3 text-sm font-semibold hover:bg-sand">
                  <Ic name={it.icon} className="h-[18px] w-[18px] text-jade-600" /> {p(it.label)}
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
