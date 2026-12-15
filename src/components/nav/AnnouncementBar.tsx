"use client";
// Live announcements from the admin console (RLS only returns active ones in their date window).
// Learners can dismiss each one; dismissals are remembered in this browser.
import { useEffect, useState } from "react";
import { Info, PartyPopper, TriangleAlert, X } from "lucide-react";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import type { Bi } from "@/lib/types";
import { listCourseChoices } from "@/services/courseChoiceService";
import { useApp } from "../AppProvider";

type A = { id: string; title: Bi; body: Bi; tone: "info" | "success" | "warning"; audience: string };
const KEY = "ss-dismissed-announcements";

export function AnnouncementBar() {
  const { p, user } = useApp();
  const [items, setItems] = useState<A[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    try {
      setHidden(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    } catch {}
    if (!isSupabaseMode || !user) return;
    const now = new Date().toISOString();
    browserSupabase()
      .from("announcements")
      .select("id, title, body, tone, audience")
      .eq("active", true)
      .lte("starts_at", now)
      .or(`ends_at.is.null,ends_at.gt.${now}`)
      .order("created_at", { ascending: false })
      .limit(10)
      .then(async ({ data }) => {
        // Course announcements go only to learners who chose that course.
        const mine = new Set((await listCourseChoices().catch(() => [])).filter((c) => c.active).map((c) => c.courseSlug));
        setItems(((data ?? []) as A[]).filter((a) => a.audience === "all" || mine.has(a.audience)));
      });
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = items.filter((a) => !hidden.includes(a.id));
  if (!show.length) return null;
  const a = show[0];
  const tone = a.tone === "warning" ? "bg-gold-100 text-gold-800" : a.tone === "success" ? "bg-jade-100 text-jade-800" : "bg-iris-100 text-iris-800";
  const Icon = a.tone === "warning" ? TriangleAlert : a.tone === "success" ? PartyPopper : Info;
  return (
    <div className={`${tone} text-sm`} role="status" data-testid="announcement">
      <div className="mx-auto flex max-w-[1400px] items-start gap-2 px-4 py-2">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p className="flex-1"><b>{p(a.title)}</b> {p(a.body)}</p>
        <button aria-label={p({ en: "Dismiss", ur: "Band karein" })} onClick={() => { const h = [...hidden, a.id]; setHidden(h); try { localStorage.setItem(KEY, JSON.stringify(h.slice(-50))); } catch {} }} className="rounded p-0.5 hover:bg-black/5"><X className="h-4 w-4" aria-hidden /></button>
      </div>
    </div>
  );
}

export function SuspendedNotice() {
  const { p, profile, signOut } = useApp();
  if (!profile?.suspended) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-cream p-6" role="alertdialog" aria-modal="true" aria-labelledby="susp-h">
      <div className="card max-w-md p-8 text-center">
        <h1 id="susp-h" className="text-2xl font-extrabold">{p({ en: "Account paused", ur: "Account rok diya gaya" })}</h1>
        <p className="mt-2 text-muted">{p({ en: "Your SkillSathi account has been paused by an administrator. Your work is safe. Please contact your course team.", ur: "Admin ne aap ka SkillSathi account rok diya hai. Aap ka kaam mehfooz hai. Apni course team se rabta karein." })}</p>
        <button className="btn btn-ghost mt-5" onClick={() => signOut()}>{p({ en: "Log out", ur: "Log out" })}</button>
      </div>
    </div>
  );
}
