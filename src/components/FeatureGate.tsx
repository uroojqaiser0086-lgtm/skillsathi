"use client";
// Hides a learning tool an admin has switched off (Admin console → Learning Tools).
import Link from "next/link";
import type { ReactNode } from "react";
import { featureOn, type FeatureKey } from "@/lib/adminConfig";
import { useApp } from "./AppProvider";

export function FeatureGate({ feature, children, quiet = false }: { feature: FeatureKey; children: ReactNode; quiet?: boolean }) {
  const { p, appSettings, adminPreview } = useApp();
  if (featureOn(appSettings.features, feature) || adminPreview) return <>{children}</>;
  if (quiet) return null;
  return (
    <div className="card mx-auto max-w-lg p-8 text-center" data-testid="feature-off">
      <p className="font-semibold">{p({ en: "This tool is switched off for now.", ur: "Yeh tool abhi band hai." })}</p>
      <p className="mt-1 text-sm text-muted">{p({ en: "Your progress is safe. Please try again later.", ur: "Aap ki progress mehfooz hai. Baad mein dobara koshish karein." })}</p>
      <Link href="/dashboard" className="btn btn-ghost btn-sm mt-4">{p({ en: "Back to your dashboard", ur: "Dashboard par wapas" })}</Link>
    </div>
  );
}
