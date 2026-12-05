"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Crown, Loader2 } from "lucide-react";
import { PLANS, type PlanId } from "@/config/plans";
import { setPlanTestMode } from "@/services/usageService";
import { useApp } from "./AppProvider";

const ALLOW_TEST_UPGRADE = process.env.NEXT_PUBLIC_ALLOW_TEST_UPGRADE !== "false";

export function PricingCards() {
  const { t, p, user, profile, refresh } = useApp();
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(plan: PlanId) {
    setBusy(plan);
    setError(null);
    const r = await setPlanTestMode(plan);
    if (!r.ok) setError(r.error ?? t("genericError"));
    await refresh();
    setBusy(null);
  }

  return (
    <div>
      <div className="grid gap-5 md:grid-cols-2">
        {(Object.keys(PLANS) as PlanId[]).map((id) => {
          const plan = PLANS[id];
          const current = profile?.plan === id;
          const premium = id === "premium";
          return (
            <div
              key={id}
              className={`card relative flex flex-col p-6 ${premium ? "border-gold-300 bg-gradient-to-b from-gold-50 to-white" : ""}`}
              data-testid={`plan-${id}`}
            >
              {premium && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gold-400 px-3 py-1 text-xs font-bold text-ink">
                  <Crown className="h-3.5 w-3.5" aria-hidden /> Premium
                </span>
              )}
              <h3 className="text-2xl font-extrabold">{p(plan.name)}</h3>
              <p className="mt-2 font-display text-3xl font-extrabold text-jade-700">{p(plan.priceLabel)}</p>
              {plan.priceNote && <p className="mt-1 text-xs font-semibold text-gold-700">{p(plan.priceNote)}</p>}
              <ul className="mt-5 flex-1 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f.en} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-hidden />
                    {p(f)}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                {!user ? (
                  <Link href="/signup" className={`btn w-full ${premium ? "btn-gold" : "btn-primary"}`}>
                    {t("signup")}
                  </Link>
                ) : current ? (
                  <div className="rounded-xl bg-jade-50 py-3 text-center text-sm font-bold text-jade-700">{t("currentPlan")}</div>
                ) : ALLOW_TEST_UPGRADE ? (
                  <button onClick={() => choose(id)} disabled={busy !== null} className={`btn w-full ${premium ? "btn-gold" : "btn-ghost"}`} data-testid={`choose-${id}`}>
                    {busy === id && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                    {premium ? t("testUpgrade") : t("testDowngrade")}
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      {user && ALLOW_TEST_UPGRADE && <p className="mt-4 text-center text-xs text-muted">{t("testModeNote")}</p>}
      {error && <p className="mt-2 text-center text-sm font-semibold text-coral-600" role="alert">{error}</p>}
    </div>
  );
}
