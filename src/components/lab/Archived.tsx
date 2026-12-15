"use client";
// Shown instead of a practice exercise an admin has archived (Admin console → Simulations).
import Link from "next/link";
import { useApp } from "../AppProvider";

export function Archived({ back }: { back: string }) {
  const { p } = useApp();
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center" data-testid="lab-archived">
      <p className="font-semibold">{p({ en: "This exercise has been retired and is no longer available.", ur: "Yeh exercise band kar di gayi hai aur ab dastiyab nahi." })}</p>
      <p className="mt-1 text-sm text-slate-600">{p({ en: "Your past attempts and XP are kept.", ur: "Aap ki pichhli koshishein aur XP mehfooz hain." })}</p>
      <Link href={back} className="mt-4 inline-block font-semibold text-emerald-700 underline">{p({ en: "Back to the lab", ur: "Lab par wapas" })}</Link>
    </div>
  );
}
