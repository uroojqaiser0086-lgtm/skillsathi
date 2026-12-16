"use client";
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SathiMark } from "./Logo";
import { useApp } from "./AppProvider";

/**
 * Client-side guard. In Supabase mode the middleware already redirects signed-out
 * users; this also covers demo mode and sends new learners to onboarding.
 */
export function RequireAuth({ children, onboarding = false }: { children: ReactNode; onboarding?: boolean }) {
  const { ready, user, profile, loadError, t, refresh } = useApp();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(path)}`);
      return;
    }
    if (!onboarding && profile && !profile.onboardedAt) router.replace("/onboarding");
  }, [ready, user, profile, onboarding, path, router]);

  if (ready && loadError && user) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <p className="font-semibold">{t("genericError")}</p>
        <p className="mt-2 text-sm text-muted">{loadError}</p>
        <button className="btn btn-primary mt-4" onClick={() => refresh()}>
          {t("tryAgain")}
        </button>
      </div>
    );
  }
  if (!ready || !user || (!onboarding && profile && !profile.onboardedAt)) {
    return <PageSkeleton label={t("loading")} />;
  }
  return <>{children}</>;
}

/** Shown for the moment the session loads: the page's own shape (top bar, title, cards) instead of a spinner. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="ss-topbar">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <SathiMark className="h-9 w-9" />
          <span className="ss-skel h-5 w-28" />
          <span className="ml-6 hidden gap-3 lg:flex">
            {[70, 80, 96, 76, 64, 84].map((w, i) => (
              <span key={i} className="ss-skel h-4" style={{ width: w }} />
            ))}
          </span>
          <span className="ml-auto flex gap-2">
            <span className="ss-skel h-9 w-20 !rounded-full" />
            <span className="ss-skel hidden h-9 w-28 !rounded-full sm:block" />
            <span className="ss-skel h-9 w-9 !rounded-full" />
          </span>
        </div>
      </div>
      <div className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6 lg:px-8">
        <span className="ss-skel block h-4 w-32" />
        <span className="ss-skel mt-3 block h-9 w-[min(420px,80%)]" />
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <span className="ss-skel block h-56 !rounded-[22px]" />
          <span className="ss-skel block h-56 !rounded-[22px]" />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="ss-skel block h-36 !rounded-[18px]" />
          ))}
        </div>
      </div>
    </div>
  );
}
