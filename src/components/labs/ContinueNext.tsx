"use client";
// After a passed lab task: the next one in the same lab, one tap away.
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CATALOG, catItem, LAB_META, type Lab } from "@/lib/portfolio/catalog";
import { useApp } from "../AppProvider";

/** The next task of the same lab, in course order. Null after the last one. */
export function nextTask(id: string) {
  const cur = catItem(id);
  if (!cur) return null;
  const list = CATALOG.filter((c) => c.lab === cur.lab);
  return list[list.findIndex((c) => c.id === id) + 1] ?? null;
}

export function ContinueNext({ id, lab, compact }: { id: string; lab: Lab; compact?: boolean }) {
  const { p } = useApp();
  const next = nextTask(id);
  const meta = LAB_META[lab];
  const href = next?.href ?? meta.base;
  const text = next ? p({ en: "Continue to next module", ur: "Agle module par jayein" }) : p({ en: `Back to ${meta.label.en}`, ur: `${meta.label.ur} par wapas` });
  if (compact) return <Link href={href} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-sm font-bold text-white hover:bg-emerald-800" data-testid="next-module-top">{next ? p({ en: "Next module", ur: "Agla module" }) : text} <ArrowRight className="h-4 w-4" aria-hidden /></Link>;
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
      <Link href={href} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-emerald-800" data-testid="next-module">{text} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Link>
      {next && <p className="mt-1.5 text-center text-[12px] text-slate-600">{next.code} · {p(next.title)}</p>}
    </div>
  );
}
