"use client";
// Profile: every certificate the learner has earned (courses and lab capstones), with view,
// share and PDF download links.
import { EmptyIllustration } from "@/components/brand/EmptyIllustration";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, Download } from "lucide-react";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import type { Bi } from "@/lib/types";
import { useApp } from "../AppProvider";

type Item = { id: string; kind: "course" | "lab"; title: Bi; date: string };
const LAB: Record<string, Bi> = {
  excel: { en: "Excel Lab capstone", ur: "Excel Lab capstone" },
  canva: { en: "Design Studio capstone", ur: "Design Studio capstone" },
  marketing: { en: "Marketing Lab capstone", ur: "Marketing Lab capstone" },
  freelance: { en: "Freelancing Lab capstone", ur: "Freelancing Lab capstone" },
  cross: { en: "Build a Business project", ur: "Build a Business project" },
};

export function MyCertificates() {
  const { p, user } = useApp();
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => {
    if (!isSupabaseMode || !user) return setItems([]);
    const sb = browserSupabase();
    Promise.all([
      sb.from("certificates").select("id, issued_at, course:courses(name)").eq("user_id", user.id),
      sb.from("lab_certificates").select("id, lab, issued_at").eq("user_id", user.id),
    ]).then(([c, l]) => {
      const a: Item[] = (c.data ?? []).map((x) => ({ id: x.id, kind: "course", title: ((x.course as unknown as { name: Bi } | null)?.name ?? { en: "Course", ur: "Course" }), date: x.issued_at }));
      const b: Item[] = (l.data ?? []).map((x) => ({ id: x.id, kind: "lab", title: LAB[x.lab] ?? { en: x.lab, ur: x.lab }, date: x.issued_at }));
      setItems([...a, ...b].sort((x, y) => y.date.localeCompare(x.date)));
    });
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="card mt-5 p-6" data-testid="my-certificates" aria-labelledby="mycert-h">
      <h2 id="mycert-h" className="flex items-center gap-2 text-xl font-extrabold"><Award className="h-5 w-5 text-gold-500" aria-hidden /> {p({ en: "My certificates", ur: "Mere certificates" })}</h2>
      {items === null ? <div className="mt-3 h-10 animate-pulse rounded-xl bg-sand" /> : items.length === 0 ? (
        <EmptyIllustration compact pose="celebrate" title={p({ en: "No certificates yet", ur: "Abhi koi certificate nahi" })} body={p({ en: "Finish a course or a lab capstone to earn your first certificate.", ur: "Pehla certificate lene ke liye koi course ya lab capstone mukammal karein." })} />
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {items.map((c) => {
            const base = c.kind === "course" ? `/certificate/${c.id}` : `/certificate/lab/${c.id}`;
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
                <span className="min-w-0 flex-1"><span className="font-semibold">{p(c.title)}</span> <span className="text-xs text-muted">· {new Date(c.date).toLocaleDateString("en-GB")}</span></span>
                <Link href={base} className="btn btn-ghost btn-sm">{p({ en: "View and share", ur: "Dekhein aur share" })}</Link>
                <a href={`${base}/pdf`} className="btn btn-gold btn-sm"><Download className="h-4 w-4" aria-hidden /> PDF</a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
