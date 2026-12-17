"use client";
// The one site footer, on public pages and on every signed-in page (after the page, so it never
// covers a lab workspace). Only the account links differ: log in / sign up, or My learning / Settings.
import Link from "next/link";
import { useApp } from "./AppProvider";
import { ContactLinks } from "./ContactLinks";
import { Logo } from "./Logo";

export function Footer() {
  const { t, p, user } = useApp();
  const link = "flex min-h-[36px] items-center text-sm text-muted hover:text-ink";
  return (
    <footer className="ss-footer relative z-[1] mt-10 print:hidden" data-testid="site-footer">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">{t("tagline")}</p>
        </div>
        <div>
          <p className="eyebrow mb-3">{p({ en: "Learn", ur: "Seekhein" })}</p>
          <Link href={user ? "/learn" : "/#paths"} className={link}>{p({ en: "Courses", ur: "Courses" })}</Link>
          <Link href="/#how" className={link}>{t("howItWorks")}</Link>
          <Link href="/pricing" className={link}>{t("navPricing")}</Link>
        </div>
        <div>
          <p className="eyebrow mb-3">{p({ en: "Account", ur: "Account" })}</p>
          {user ? (
            <>
              <Link href="/progress" className={link}>{p({ en: "My learning", ur: "Meri learning" })}</Link>
              <Link href="/settings" className={link}>{p({ en: "Settings", ur: "Settings" })}</Link>
            </>
          ) : (
            <>
              <Link href="/login" className={link}>{t("login")}</Link>
              <Link href="/signup" className={link}>{t("signup")}</Link>
            </>
          )}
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
