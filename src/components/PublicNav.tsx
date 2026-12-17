"use client";
import Link from "next/link";
import { Logo } from "./Logo";
import { ContactLinks } from "./ContactLinks";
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

export function Footer() {
  const { t, p } = useApp();
  return (
    <footer className="ss-footer mt-10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">{t("tagline")}</p>
        </div>
        <div>
          <p className="eyebrow mb-3">{p({ en: "Learn", ur: "Seekhein" })}</p>
          <Link href="/#paths" className="block py-1 text-sm text-muted hover:text-ink">{p({ en: "Courses", ur: "Courses" })}</Link>
          <Link href="/#how" className="block py-1 text-sm text-muted hover:text-ink">{t("howItWorks")}</Link>
          <Link href="/pricing" className="block py-1 text-sm text-muted hover:text-ink">{t("navPricing")}</Link>
        </div>
        <div>
          <p className="eyebrow mb-3">{p({ en: "Account", ur: "Account" })}</p>
          <Link href="/login" className="block py-1 text-sm text-muted hover:text-ink">{t("login")}</Link>
          <Link href="/signup" className="block py-1 text-sm text-muted hover:text-ink">{t("signup")}</Link>
        </div>
        <div>
          <p className="eyebrow mb-1">{p({ en: "Contact us", ur: "Rabta karein" })}</p>
          <ContactLinks />
          <p className="mt-3 text-sm text-muted">Generative AI for Business course project</p>
        </div>
      </div>
    </footer>
  );
}
