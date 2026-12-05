"use client";
import Link from "next/link";
import { Logo } from "./Logo";
import { LangToggle } from "./LangToggle";
import { useApp } from "./AppProvider";

export function PublicNav() {
  const { t, user } = useApp();
  return (
    <header className="sticky top-0 z-20 border-b-2 border-line bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Site">
          <Link href="/pricing" className="hidden rounded-lg px-2 py-1 text-sm font-semibold text-muted hover:text-ink sm:inline">
            {t("navPricing")}
          </Link>
          <div className="hidden sm:block">
            <LangToggle compact />
          </div>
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
        </nav>
      </div>
      <div className="flex justify-center border-t border-line py-2 sm:hidden">
        <LangToggle compact />
      </div>
    </header>
  );
}

export function Footer() {
  const { t } = useApp();
  return (
    <footer className="border-t-2 border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo />
        <p>{t("tagline")}</p>
        <p>Generative AI for Business course project</p>
      </div>
    </footer>
  );
}
