"use client";
import Link from "next/link";
import { Logo } from "./Logo";
import { useApp } from "./AppProvider";
import { Ic } from "./ds/Icon";
import { useMotion } from "./ds/motion";

/** Public top bar (signed out pages): frosted cream, wordmark, a few links, language, motion and theme. */
export function PublicNav() {
  const { t, p, user, lang, setLang, setAppearance } = useApp();
  const motion = useMotion();
  const dark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  return (
    <header className="ss-topbar">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Logo />
        <nav className="ml-4 hidden items-center gap-0.5 md:flex" aria-label="Site">
          <Link href="/#paths" className="ss-navlink"><Ic name="layers" /> {p({ en: "Courses", ur: "Courses" })}</Link>
          <Link href="/#how" className="ss-navlink"><Ic name="playCircle" /> {t("howItWorks")}</Link>
          <Link href="/pricing" className="ss-navlink"><Ic name="award" /> {t("navPricing")}</Link>
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" onClick={() => setLang(lang === "en" ? "ur" : "en")} className="ss-iconbtn focus-ring font-mono text-[12px] font-bold" aria-label={lang === "en" ? "Switch to Roman Urdu" : "Switch to English"} data-testid="public-lang">
            {lang === "en" ? "EN" : "UR"}
          </button>
          <button type="button" onClick={motion.toggle} aria-pressed={motion.reduced} className="ss-iconbtn focus-ring hidden sm:inline-grid" aria-label={p({ en: "Reduce motion", ur: "Motion kam karein" })}>
            <Ic name="wave" />
          </button>
          <button type="button" onClick={() => setAppearance({ mode: dark ? "light" : "dark" })} className="ss-iconbtn focus-ring hidden sm:inline-grid" aria-label={dark ? p({ en: "Switch to light mode", ur: "Roshan mode" }) : p({ en: "Switch to dark mode", ur: "Andhera mode" })}>
            <Ic name={dark ? "sun" : "moon"} />
          </button>
          {user ? (
            <Link href="/dashboard" className="btn btn-primary btn-sm">
              {t("navDashboard")}
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                {t("login")}
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm hidden sm:inline-flex">
                {t("signup")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
