"use client";
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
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
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-muted" aria-live="polite">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden /> {t("loading")}
      </div>
    );
  }
  return <>{children}</>;
}
