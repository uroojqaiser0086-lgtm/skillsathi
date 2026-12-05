"use client";
import { Info } from "lucide-react";
import { isSupabaseMode } from "@/lib/mode";
import { useApp } from "./AppProvider";

/** Shown on every page when Supabase is not configured. */
export function DemoBanner() {
  const { t } = useApp();
  if (isSupabaseMode) return null;
  return (
    <div role="status" className="flex items-start gap-2 bg-gold-100 px-4 py-2 text-sm text-gold-700 sm:items-center sm:justify-center">
      <Info className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" aria-hidden />
      <span>{t("demoBanner")}</span>
    </div>
  );
}
