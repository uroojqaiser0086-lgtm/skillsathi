"use client";
// Settings: my courses and confidence, appearance (theme + light/dark), language, avatar and,
// for administrators, Admin Preview Mode.
import { useEffect, useState } from "react";
import { Check, Eye, Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { courseMeta } from "@/lib/courseMeta";
import { DEFAULT_APPEARANCE, MODES, THEMES } from "@/lib/themes";
import type { Confidence, CourseChoice, PublicCourse } from "@/lib/types";
import * as courseService from "@/services/courseService";
import { CONFIDENCE, listCourseChoices, saveCourseChoices } from "@/services/courseChoiceService";
import { useApp } from "../AppProvider";
import { Sathi, sathiFor } from "../brand/Sathi";
import { AvatarBuilder } from "./AvatarBuilder";

function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-24 p-6" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="text-xl font-extrabold">{title}</h2>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function SettingsView() {
  const { p, lang, setLang, appearance, setAppearance, profile, adminPreview, setAdminPreview } = useApp();
  const [courses, setCourses] = useState<PublicCourse[] | null>(null);
  const [choices, setChoices] = useState<CourseChoice[]>([]);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    courseService.listCourses().then(setCourses).catch(() => setCourses([]));
    listCourseChoices().then(setChoices).catch(() => {});
  }, []);

  const active = (slug: string) => choices.find((c) => c.courseSlug === slug && c.active);
  async function update(slug: string, on: boolean, confidence?: Confidence) {
    const next = (courses ?? [])
      .map((c) => {
        const cur = choices.find((x) => x.courseSlug === c.slug);
        if (c.slug === slug) return on ? { courseSlug: slug, confidence: confidence ?? cur?.confidence ?? "beginner" } : null;
        return cur?.active ? { courseSlug: c.slug, confidence: cur.confidence } : null;
      })
      .filter((x): x is { courseSlug: string; confidence: Confidence } => Boolean(x));
    setChoices(await saveCourseChoices(next));
    setSaved(p({ en: "Saved.", ur: "Save ho gaya." }));
    setTimeout(() => setSaved(null), 2000);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6" data-testid="settings-page">
      <h1 className="text-3xl font-extrabold">{p({ en: "Settings", ur: "Settings" })}</h1>

      <Section id="courses" title={p({ en: "My courses", ur: "Mere courses" })} sub={p({ en: "Choose what you're learning and how confident you feel. Removing a course keeps all your past work.", ur: "Jo seekh rahe hain aur jitna aitmaad hai chunein. Course hatane se purana kaam mehfooz rehta hai." })}>
        <div className="space-y-3">
          {(courses ?? []).map((c) => {
            const ch = active(c.slug);
            return (
              <div key={c.slug} className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 p-3 ${ch ? "border-jade-300 bg-jade-50/50" : "border-line"}`}>
                <Sathi pose="wave" course={sathiFor(c.slug)} size={44} title="" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{p(c.name)}</p>
                  <p className="text-xs text-muted">{courseMeta(c.slug).skills.map((s) => p(s)).join(" · ")}</p>
                </div>
                {ch && (
                  <select className="input w-auto py-1.5 text-sm" value={ch.confidence} onChange={(e) => update(c.slug, true, e.target.value as Confidence)} aria-label={p({ en: "Confidence", ur: "Aitmaad" })}>
                    {CONFIDENCE.map((o) => <option key={o.id} value={o.id}>{p(o.label)}</option>)}
                  </select>
                )}
                <button className={`btn btn-sm ${ch ? "btn-ghost" : "btn-primary"}`} onClick={() => update(c.slug, !ch)} data-testid={`settings-course-${c.slug}`}>
                  {ch ? p({ en: "Remove", ur: "Hatayein" }) : p({ en: "Add", ur: "Shamil karein" })}
                </button>
              </div>
            );
          })}
          {saved && <p className="text-sm font-semibold text-jade-700" role="status">{saved}</p>}
        </div>
      </Section>

      <Section id="appearance" title={p({ en: "Appearance", ur: "Andaaz" })} sub={p({ en: "Pick a theme and light or dark mode. Saved to your account on every device.", ur: "Theme aur roshan ya andhera mode chunein. Har device par aap ke account mein save." })}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map((t) => {
            const on = appearance.theme === t.id;
            return (
              <button key={t.id} type="button" aria-pressed={on} onClick={() => setAppearance({ theme: t.id })} className={`focus-ring overflow-hidden rounded-2xl border-2 text-left transition ${on ? "border-jade-500 ring-2 ring-jade-200" : "border-line hover:border-jade-200"}`} data-testid={`theme-${t.id}`}>
                {/* mini preview of the theme */}
                <div className="p-3" style={{ background: t.swatch[1] }}>
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full" style={{ background: t.swatch[0] }} />
                    <span className="h-2 w-16 rounded-full" style={{ background: t.swatch[0], opacity: 0.7 }} />
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    <span className="h-8 rounded-lg" style={{ background: t.swatch[2] }} />
                    <span className="h-8 rounded-lg" style={{ background: t.swatch[3] }} />
                    <span className="h-8 rounded-lg" style={{ background: t.swatch[4] }} />
                  </div>
                  <span className="mt-2 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: t.swatch[0] }}>Continue</span>
                </div>
                <div className="flex items-center justify-between bg-white px-3 py-2">
                  <span>
                    <span className="block text-sm font-bold">{p(t.name)}</span>
                    <span className="block text-xs text-muted">{p(t.blurb)}</span>
                  </span>
                  {on && <Check className="h-5 w-5 text-jade-600" aria-hidden />}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {MODES.map((m) => {
            const Icon = m.id === "light" ? Sun : m.id === "dark" ? Moon : Monitor;
            return (
              <button key={m.id} type="button" aria-pressed={appearance.mode === m.id} onClick={() => setAppearance({ mode: m.id })} className={`focus-ring inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-sm font-bold ${appearance.mode === m.id ? "border-jade-500 bg-jade-50" : "border-line"}`} data-testid={`mode-${m.id}`}>
                <Icon className="h-4 w-4" aria-hidden /> {p(m.name)}
              </button>
            );
          })}
          <button type="button" onClick={() => setAppearance(DEFAULT_APPEARANCE)} className="ml-auto inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-ink" data-testid="theme-restore">
            <RotateCcw className="h-4 w-4" aria-hidden /> {p({ en: "Restore default", ur: "Default wapas" })}
          </button>
        </div>
      </Section>

      <Section id="language" title={p({ en: "Language", ur: "Zabaan" })}>
        <div className="flex gap-2">
          {(["en", "ur"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`focus-ring rounded-xl border-2 px-4 py-2 font-bold ${lang === l ? "border-jade-500 bg-jade-50" : "border-line"}`}>{l === "en" ? "English" : "Roman Urdu"}</button>
          ))}
        </div>
      </Section>

      <Section id="avatar" title={p({ en: "Your avatar", ur: "Aap ka avatar" })} sub={p({ en: "Shown on your home page, profile, portfolio and in the weekly league.", ur: "Home page, profile, portfolio aur weekly league mein dikhta hai." })}>
        <AvatarBuilder />
      </Section>

      {profile?.isAdmin && (
        <Section id="admin" title={p({ en: "Admin Preview Mode", ur: "Admin Preview Mode" })} sub={p({ en: "Unlocks every level, lesson, lab and final project for inspection. While on, practice is graded but gives no XP, achievements, completion or certificates. Turn off to experience SkillSathi as a learner.", ur: "Inspection ke liye har level, lesson, lab aur final project khol deta. On hone par grading hoti lekin XP, achievements, completion ya certificate nahi. Learner ki tarah dekhne ke liye off karein." })}>
          <button type="button" onClick={() => setAdminPreview(!adminPreview)} className={`btn ${adminPreview ? "btn-gold" : "btn-ghost"}`} data-testid="admin-preview-toggle">
            <Eye className="h-4 w-4" aria-hidden /> {adminPreview ? p({ en: "Preview is ON: turn off", ur: "Preview ON hai: band karein" }) : p({ en: "Turn on Admin Preview", ur: "Admin Preview on karein" })}
          </button>
        </Section>
      )}
    </div>
  );
}
