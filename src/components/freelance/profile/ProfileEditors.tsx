"use client";
// Edit dialogs for each profile section. Each works on a draft copy; Sathi sees the draft
// (unsaved edits) while it's open, and the instant checks for that section update as you type.
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { ART, CATEGORIES, EXPERIENCE_LEVELS, LANGUAGES, LANGUAGE_LEVELS, PK_CITIES, getCategory, type Bi } from "@content/freelance";
import { LIMITS, newId, type FlEducation, type FlCert, type FlPortfolioItem, type FlProfile } from "@/lib/freelance/model";
import { checkProfile } from "@/lib/freelance/profileCheck";
import { useApp } from "../../AppProvider";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { SampleArt } from "../SampleArt";
import { AvatarPicker } from "./ProfileSetup";
import { Button, Field, Modal, SkillChip, TipList, cx, inputCls } from "../ui";

export type Section = "intro" | "title" | "overview" | "skills" | "rate" | "languages" | "portfolio" | "education" | "certs";

export function ProfileEditor({ section, item, onClose }: { section: Section; item?: string; onClose: () => void }) {
  const { p } = useApp();
  const { state, saveProfile, toast } = useFreelance();
  const [d, setD] = useState<FlProfile>(() => structuredClone(state!.profile!));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Tips and Sathi's copy follow a moment after typing, so every key press stays instant.
  const later = useDeferredValue(d);
  const [shared, setShared] = useState(d);
  useEffect(() => {
    const t = setTimeout(() => setShared(d), 600);
    return () => clearTimeout(t);
  }, [d]);
  useSathiPage({ page: "profile", profile: shared });
  const set = (patch: Partial<FlProfile>) => setD((x) => ({ ...x, ...patch }));
  const report = useMemo(() => checkProfile(later), [later]);
  const tips = (area: string) => report.tips.filter((t) => t.area === area);

  async function save() {
    setBusy(true);
    setErr(null);
    const r = await saveProfile(d);
    setBusy(false);
    if (!r.ok) return setErr(p(r.message));
    toast("success", p({ en: "Profile updated", ur: "Profile update ho gayi" }));
    onClose();
  }

  const TITLES: Record<Section, Bi> = {
    intro: { en: "Name, photo and location", ur: "Naam, photo aur location" },
    title: { en: "Title and niche", ur: "Title aur niche" },
    overview: { en: "Overview", ur: "Overview" },
    skills: { en: "Skills", ur: "Skills" },
    rate: { en: "Hourly rate and experience", ur: "Hourly rate aur tajurba" },
    languages: { en: "Languages", ur: "Zubanein" },
    portfolio: { en: item ? "Edit portfolio project" : "Add a portfolio project", ur: item ? "Portfolio project edit karein" : "Portfolio project shamil karein" },
    education: { en: "Education", ur: "Taleem" },
    certs: { en: "Certifications", ur: "Certificates" },
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={p(TITLES[section])}
      wide={section === "portfolio" || section === "overview" || section === "skills"}
      testId={`editor-${section}`}
      footer={
        <>
          {err && <p className="mr-auto self-center text-sm font-medium text-red-600">{err}</p>}
          <Button variant="secondary" onClick={onClose}>
            {p({ en: "Cancel", ur: "Cancel" })}
          </Button>
          <Button onClick={save} busy={busy} data-testid="editor-save">
            {p({ en: "Save", ur: "Save" })}
          </Button>
        </>
      }
    >
      {section === "intro" && (
        <div className="space-y-5">
          <Field label={p({ en: "Name", ur: "Naam" })} htmlFor="ed-name">
            <input id="ed-name" className={inputCls()} maxLength={LIMITS.name} value={d.displayName} onChange={(e) => set({ displayName: e.target.value })} />
          </Field>
          <AvatarPicker value={d.avatar} name={d.displayName} onChange={(avatar) => set({ avatar })} />
          <Field label={p({ en: "City", ur: "Shehar" })} htmlFor="ed-city">
            <select id="ed-city" className={inputCls()} value={d.city} onChange={(e) => set({ city: e.target.value })}>
              <option value="">{p({ en: "Choose your city", ur: "Shehar chunein" })}</option>
              {PK_CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
      )}

      {section === "title" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={p({ en: "Category", ur: "Category" })} htmlFor="ed-cat">
              <select id="ed-cat" className={inputCls()} value={d.category} onChange={(e) => set({ category: e.target.value, subcategory: "" })}>
                <option value="">{p({ en: "Choose", ur: "Chunein" })}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {p(c.name)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={p({ en: "Speciality", ur: "Speciality" })} htmlFor="ed-sub">
              <select id="ed-sub" className={inputCls()} value={d.subcategory} onChange={(e) => set({ subcategory: e.target.value })} disabled={!d.category}>
                <option value="">{p({ en: "Choose", ur: "Chunein" })}</option>
                {getCategory(d.category)?.subcategories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {p(s.name)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label={p({ en: "Professional title", ur: "Professional title" })} htmlFor="ed-title" count={d.title.length} max={LIMITS.title}>
            <input id="ed-title" className={inputCls()} maxLength={LIMITS.title} value={d.title} onChange={(e) => set({ title: e.target.value })} data-testid="ed-title" />
          </Field>
          <LiveTips tips={[...tips("title"), ...tips("niche")]} />
        </div>
      )}

      {section === "overview" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
          <Field
            label={p({ en: "Overview", ur: "Overview" })}
            htmlFor="ed-ov"
            count={d.overview.length}
            max={LIMITS.overview}
            hint={p({ en: "Open with what you do for clients, show proof (projects, tools, numbers), and end with a next step.", ur: "Shuru mein batayein clients ke liye kya karte hain, saboot dein (projects, tools, numbers), aur aakhir mein agla qadam." })}
          >
            <textarea id="ed-ov" rows={14} className={cx(inputCls(), "min-h-[220px] resize-y leading-relaxed !text-base")} maxLength={LIMITS.overview} value={d.overview} onChange={(e) => set({ overview: e.target.value })} data-testid="ed-overview" />
          </Field>
          <LiveTips tips={tips("overview")} />
        </div>
      )}

      {section === "skills" && <SkillsEditor d={d} set={set} tips={tips("skills")} />}

      {section === "rate" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {EXPERIENCE_LEVELS.map((x) => (
              <button key={x.id} type="button" onClick={() => set({ experience: x.id })} className={cx("rounded-xl border p-3 text-left", d.experience === x.id ? "border-jade-600 bg-jade-50 ring-1 ring-jade-600" : "border-slate-200")} aria-pressed={d.experience === x.id}>
                <span className="block text-sm font-semibold">{p(x.name)}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{p(x.hint)}</span>
              </button>
            ))}
          </div>
          <Field label={p({ en: "Hourly rate (USD)", ur: "Ghante ka rate (USD)" })} htmlFor="ed-rate">
            <div className="relative max-w-xs">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
              <input id="ed-rate" type="number" min={3} max={200} className={cx(inputCls(), "pl-7 pr-12")} value={d.hourlyRate || ""} onChange={(e) => set({ hourlyRate: Math.max(0, Math.min(200, Number(e.target.value) || 0)) })} />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">/hr</span>
            </div>
          </Field>
          {d.hourlyRate > 0 && (
            <p className="text-sm text-slate-600">
              {p({ en: "After a simulated 10% service fee you'd receive", ur: "Simulated 10% fee ke baad aap ko milenge" })} <strong>${(d.hourlyRate * 0.9).toFixed(2)}/hr</strong> ({p({ en: "about", ur: "taqreeban" })} PKR {Math.round(d.hourlyRate * 0.9 * 280).toLocaleString()}).
            </p>
          )}
          <LiveTips tips={tips("rate")} />
        </div>
      )}

      {section === "languages" && (
        <div className="space-y-3">
          {d.languages.map((l, i) => (
            <div key={i} className="flex items-center gap-2">
              <select className={inputCls()} value={l.name} onChange={(e) => set({ languages: d.languages.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} aria-label={p({ en: "Language", ur: "Zubaan" })}>
                {LANGUAGES.map((x) => (
                  <option key={x} disabled={x !== l.name && d.languages.some((y) => y.name === x)}>
                    {x}
                  </option>
                ))}
              </select>
              <select className={inputCls()} value={l.level} onChange={(e) => set({ languages: d.languages.map((x, j) => (j === i ? { ...x, level: e.target.value as typeof x.level } : x)) })} aria-label="Level">
                {LANGUAGE_LEVELS.map((x) => (
                  <option key={x.id} value={x.id}>
                    {p(x.name)}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => set({ languages: d.languages.filter((_, j) => j !== i) })} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Remove">
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          {d.languages.length < LIMITS.languages && (
            <Button variant="secondary" size="sm" onClick={() => set({ languages: [...d.languages, { name: LANGUAGES.find((x) => !d.languages.some((y) => y.name === x)) ?? "English", level: "conversational" }] })}>
              <Plus className="h-4 w-4" aria-hidden /> {p({ en: "Add a language", ur: "Zuban shamil karein" })}
            </Button>
          )}
          <LiveTips tips={tips("languages")} />
        </div>
      )}

      {section === "portfolio" && <PortfolioEditor d={d} set={set} itemId={item} />}
      {section === "education" && <EducationEditor d={d} set={set} />}
      {section === "certs" && <CertEditor d={d} set={set} />}
    </Modal>
  );
}

function LiveTips({ tips }: { tips: ReturnType<typeof checkProfile>["tips"] }) {
  if (!tips.length) return null;
  return (
    <aside className="rounded-xl bg-iris-50/60 p-4 ring-1 ring-iris-100" data-testid="live-tips">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-iris-700">Sathi</p>
      <TipList tips={tips} />
    </aside>
  );
}

function SkillsEditor({ d, set, tips }: { d: FlProfile; set: (p: Partial<FlProfile>) => void; tips: ReturnType<typeof checkProfile>["tips"] }) {
  const { p } = useApp();
  const [q, setQ] = useState("");
  const cat = getCategory(d.category);
  const all = Array.from(new Set([...(cat?.skills ?? []), ...CATEGORIES.flatMap((c) => c.skills)]));
  const shown = all.filter((s) => !d.skills.includes(s) && s.toLowerCase().includes(q.toLowerCase())).slice(0, 24);
  const add = (s: string) => d.skills.length < LIMITS.skills && !d.skills.includes(s) && set({ skills: [...d.skills, s] });
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-800">
          {p({ en: "Your skills", ur: "Aap ki skills" })} <span className="font-normal text-slate-400">({d.skills.length}/{LIMITS.skills})</span>
        </p>
        <div className="flex min-h-12 flex-wrap gap-2 rounded-lg border border-slate-300 p-2">
          {d.skills.map((s) => (
            <span key={s} className="inline-flex items-center gap-1 rounded-full bg-jade-600 py-1 pl-3 pr-1.5 text-[13px] font-medium text-white">
              {s}
              <button type="button" onClick={() => set({ skills: d.skills.filter((x) => x !== s) })} className="rounded-full p-0.5 hover:bg-white/20" aria-label={`Remove ${s}`}>
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </span>
          ))}
          {!d.skills.length && <span className="px-1 py-1 text-sm text-slate-400">{p({ en: "Pick skills below", ur: "Neeche se skills chunein" })}</span>}
        </div>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          className={cx(inputCls(), "pl-9")}
          placeholder={p({ en: "Search skills, or type your own and press Enter", ur: "Skills search karein, ya apni likh kar Enter dabayein" })}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && q.trim()) {
              e.preventDefault();
              add(q.trim().slice(0, 40));
              setQ("");
            }
          }}
          data-testid="skill-search"
        />
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{cat ? p({ en: `Suggested for ${cat.name.en}`, ur: `${cat.name.ur} ke liye mashwara` }) : p({ en: "Popular skills", ur: "Maqbool skills" })}</p>
        <div className="flex flex-wrap gap-2">
          {shown.map((s) => (
            <SkillChip key={s} onClick={() => add(s)}>
              <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> {s}
            </SkillChip>
          ))}
        </div>
      </div>
      <LiveTips tips={tips} />
    </div>
  );
}

function PortfolioEditor({ d, set, itemId }: { d: FlProfile; set: (p: Partial<FlProfile>) => void; itemId?: string }) {
  const { p } = useApp();
  const [id] = useState(() => itemId ?? newId("p"));
  const existing = d.portfolio.find((x) => x.id === id);
  const item: FlPortfolioItem = existing ?? { id, title: "", description: "", artId: "", category: d.category, skills: [], role: "" };
  const update = (patch: Partial<FlPortfolioItem>) => {
    const next = { ...item, ...patch };
    set({ portfolio: existing ? d.portfolio.map((x) => (x.id === id ? next : x)) : [...d.portfolio, next] });
  };
  const [filter, setFilter] = useState<string>(d.category || "all");
  const arts = ART.filter((a) => filter === "all" || a.category === filter);
  const tips = checkProfile({ ...d, portfolio: [item] }).tips.filter((t) => t.area === "portfolio" && t.kind !== "good");
  return (
    <div className="space-y-5" data-testid="portfolio-editor">
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-800">{p({ en: "Project image", ur: "Project ki image" })}</p>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {[{ id: "all", name: { en: "All", ur: "Sab" } }, ...CATEGORIES].map((c) => (
            <button key={c.id} type="button" onClick={() => setFilter(c.id)} className={cx("rounded-full px-3 py-1 text-xs font-semibold", filter === c.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
              {p(c.name)}
            </button>
          ))}
        </div>
        <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
          {arts.map((a) => (
            <button key={a.id} type="button" onClick={() => update({ artId: a.id, category: a.category, title: item.title || a.title })} className={cx("overflow-hidden rounded-lg ring-offset-2 transition", item.artId === a.id ? "ring-2 ring-jade-600" : "ring-1 ring-slate-200 hover:ring-slate-400")} aria-pressed={item.artId === a.id} title={a.title} data-testid={`art-${a.id}`}>
              <SampleArt id={a.id} className="block aspect-[3/2] w-full" />
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">{p({ en: "Sample images stand in for your own work in the Lab.", ur: "Lab mein sample images aap ke apne kaam ki jagah hain." })}</p>
      </div>
      <Field label={p({ en: "Project title", ur: "Project ka title" })} htmlFor="pf-title" count={item.title.length} max={LIMITS.portfolioTitle}>
        <input id="pf-title" className={inputCls()} maxLength={LIMITS.portfolioTitle} value={item.title} onChange={(e) => update({ title: e.target.value })} data-testid="pf-title" />
      </Field>
      <Field label={p({ en: "Your role", ur: "Aap ka kirdar" })} htmlFor="pf-role" optional>
        <input id="pf-role" className={inputCls()} maxLength={LIMITS.text} value={item.role} onChange={(e) => update({ role: e.target.value })} placeholder={p({ en: "e.g. Designer, Social media manager", ur: "maslan Designer, Social media manager" })} />
      </Field>
      <Field
        label={p({ en: "Project description", ur: "Project ki tafseel" })}
        htmlFor="pf-desc"
        count={item.description.length}
        max={LIMITS.portfolioDesc}
        hint={p({ en: "The client's problem, what you did, and the result (a number if you have one). Practice and class projects are fine; say so.", ur: "Client ka masla, aap ne kya kiya, aur nateeja (number ho to behtar). Practice aur class projects bhi theek hain; bata dein." })}
      >
        <textarea id="pf-desc" rows={5} className={cx(inputCls(), "resize-y")} maxLength={LIMITS.portfolioDesc} value={item.description} onChange={(e) => update({ description: e.target.value })} data-testid="pf-desc" />
      </Field>
      {(item.title || item.description) && tips.length > 0 && <LiveTips tips={tips} />}
      {existing && (
        <Button variant="danger" size="sm" onClick={() => set({ portfolio: d.portfolio.filter((x) => x.id !== id) })}>
          <Trash2 className="h-4 w-4" aria-hidden /> {p({ en: "Remove this project", ur: "Yeh project hatayein" })}
        </Button>
      )}
    </div>
  );
}

function EducationEditor({ d, set }: { d: FlProfile; set: (p: Partial<FlProfile>) => void }) {
  const { p } = useApp();
  const upd = (i: number, patch: Partial<FlEducation>) => set({ education: d.education.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return (
    <div className="space-y-4">
      {d.education.map((e, i) => (
        <div key={e.id} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
          <input className={inputCls()} placeholder={p({ en: "School or university", ur: "School ya university" })} value={e.school} maxLength={LIMITS.text} onChange={(ev) => upd(i, { school: ev.target.value })} aria-label="School" />
          <input className={inputCls()} placeholder={p({ en: "Degree (e.g. BSc)", ur: "Degree (maslan BSc)" })} value={e.degree} maxLength={LIMITS.text} onChange={(ev) => upd(i, { degree: ev.target.value })} aria-label="Degree" />
          <input className={inputCls()} placeholder={p({ en: "Field of study", ur: "Mazmoon" })} value={e.field} maxLength={LIMITS.text} onChange={(ev) => upd(i, { field: ev.target.value })} aria-label="Field" />
          <div className="flex gap-2">
            <input type="number" className={inputCls()} placeholder="From" value={e.from ?? ""} onChange={(ev) => upd(i, { from: Number(ev.target.value) || null })} aria-label={p({ en: "From year", ur: "Saal se" })} />
            <input type="number" className={inputCls()} placeholder="To" value={e.to ?? ""} onChange={(ev) => upd(i, { to: Number(ev.target.value) || null })} aria-label={p({ en: "To year", ur: "Saal tak" })} />
            <button type="button" onClick={() => set({ education: d.education.filter((_, j) => j !== i) })} className="rounded-lg px-2 text-slate-500 hover:bg-slate-100" aria-label="Remove">
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      ))}
      {d.education.length < LIMITS.education && (
        <Button variant="secondary" size="sm" onClick={() => set({ education: [...d.education, { id: newId("e"), school: "", degree: "", field: "", from: null, to: null }] })}>
          <Plus className="h-4 w-4" aria-hidden /> {p({ en: "Add education", ur: "Taleem shamil karein" })}
        </Button>
      )}
    </div>
  );
}

function CertEditor({ d, set }: { d: FlProfile; set: (p: Partial<FlProfile>) => void }) {
  const { p } = useApp();
  const upd = (i: number, patch: Partial<FlCert>) => set({ certifications: d.certifications.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return (
    <div className="space-y-4">
      {d.certifications.map((c, i) => (
        <div key={c.id} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-[1fr_1fr_110px_auto]">
          <input className={inputCls()} placeholder={p({ en: "Certificate", ur: "Certificate" })} value={c.name} maxLength={LIMITS.text} onChange={(ev) => upd(i, { name: ev.target.value })} aria-label={p({ en: "Certificate", ur: "Certificate" })} />
          <input className={inputCls()} placeholder={p({ en: "Issued by", ur: "Jaari karne wala" })} value={c.issuer} maxLength={LIMITS.text} onChange={(ev) => upd(i, { issuer: ev.target.value })} aria-label="Issuer" />
          <input type="number" className={inputCls()} placeholder="Year" value={c.year ?? ""} onChange={(ev) => upd(i, { year: Number(ev.target.value) || null })} aria-label="Year" />
          <button type="button" onClick={() => set({ certifications: d.certifications.filter((_, j) => j !== i) })} className="rounded-lg px-2 text-slate-500 hover:bg-slate-100" aria-label="Remove">
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
      {d.certifications.length < LIMITS.certs && (
        <Button variant="secondary" size="sm" onClick={() => set({ certifications: [...d.certifications, { id: newId("c"), name: "", issuer: "SkillSathi", year: new Date().getFullYear() }] })}>
          <Plus className="h-4 w-4" aria-hidden /> {p({ en: "Add a certificate", ur: "Certificate shamil karein" })}
        </Button>
      )}
    </div>
  );
}
