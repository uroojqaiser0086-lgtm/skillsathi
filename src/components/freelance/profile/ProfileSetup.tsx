"use client";
// First-time profile setup: the few things every freelancer profile needs before anything
// else (photo, niche, title, level, rate, city). The rest is filled in on the profile page.
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AVATARS, AVATAR_COLORS, CATEGORIES, EXPERIENCE_LEVELS, PK_CITIES, getCategory } from "@content/freelance";
import { emptyProfile, type FlProfile } from "@/lib/freelance/model";
import { checkProfile } from "@/lib/freelance/profileCheck";
import { useApp } from "../../AppProvider";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { AvatarArt, Avatar, Button, Card, Field, TipList, cx, inputCls } from "../ui";
import { CategoryIcon } from "../icons";

export function ProfileSetup({ onDone }: { onDone?: () => void }) {
  const { p, profile: account } = useApp();
  const { saveProfile, toast } = useFreelance();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<FlProfile>(() => emptyProfile(account?.fullName ?? ""));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useSathiPage({ page: "profile", profile: d });
  const set = (patch: Partial<FlProfile>) => setD((x) => ({ ...x, ...patch }));
  const cat = getCategory(d.category);
  const titleTips = checkProfile(d).tips.filter((t) => t.area === "title");

  const can = [d.displayName.trim().length >= 3, !!d.category && !!d.subcategory, d.title.trim().length >= 10, d.hourlyRate > 0 && !!d.city][step];
  const steps = [
    { en: "You", ur: "Aap" },
    { en: "Your niche", ur: "Aap ka niche" },
    { en: "Your title", ur: "Aap ka title" },
    { en: "Rate and location", ur: "Rate aur location" },
  ];

  async function finish() {
    setBusy(true);
    setErr(null);
    const r = await saveProfile(d);
    setBusy(false);
    if (!r.ok) return setErr(p(r.message));
    toast("success", p({ en: "Profile created. Now add your overview, skills and portfolio.", ur: "Profile ban gayi. Ab overview, skills aur portfolio shamil karein." }));
    onDone?.();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-jade-700">{p({ en: "Freelancing Lab", ur: "Freelancing Lab" })}</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{p({ en: "Create your freelancer profile", ur: "Apni freelancer profile banayein" })}</h1>
        <p className="mx-auto mt-2 max-w-xl text-slate-600">
          {p({
            en: "Clients check your profile before they reply to a proposal or order a gig. Let's set up the basics; it takes about two minutes.",
            ur: "Clients proposal ka jawab dene ya gig order karne se pehle profile dekhte hain. Chaliye buniyadi cheezein set karein; do minute lagenge.",
          })}
        </p>
      </div>
      <ol className="mb-6 flex items-center justify-center gap-2" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className={cx("flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold", i < step ? "bg-jade-600 text-white" : i === step ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-500")}>{i < step ? <Check className="h-4 w-4" aria-hidden /> : i + 1}</span>
            <span className={cx("hidden text-sm font-medium sm:inline", i === step ? "text-slate-900" : "text-slate-500")}>{p(s)}</span>
            {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-slate-300 sm:w-10" aria-hidden />}
          </li>
        ))}
      </ol>

      <Card className="p-6 sm:p-8" data-testid="profile-setup">
        {step === 0 && (
          <div className="space-y-6">
            <Field label={p({ en: "Your name as clients will see it", ur: "Aap ka naam jaise clients dekhenge" })} htmlFor="fl-name">
              <input id="fl-name" className={inputCls()} value={d.displayName} maxLength={60} onChange={(e) => set({ displayName: e.target.value })} data-testid="setup-name" />
            </Field>
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-800">{p({ en: "Profile photo", ur: "Profile photo" })}</p>
              <p className="mb-3 text-xs text-slate-500">{p({ en: "In the Lab you pick an avatar. On real platforms, use a clear, friendly photo of your face.", ur: "Lab mein avatar chunein. Asal platforms par apni saaf, muskurati photo lagayein." })}</p>
              <AvatarPicker value={d.avatar} name={d.displayName} onChange={(avatar) => set({ avatar })} />
            </div>
          </div>
        )}
        {step === 1 && (
          <div>
            <p className="mb-4 font-semibold text-slate-800">{p({ en: "What's the main kind of work you want to do?", ur: "Aap zyada tar kis qisam ka kaam karna chahte hain?" })}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => set({ category: c.id, subcategory: "" })}
                  className={cx("flex items-center gap-3 rounded-xl border p-4 text-left transition", d.category === c.id ? "border-jade-600 bg-jade-50 ring-1 ring-jade-600" : "border-slate-200 hover:border-slate-400")}
                  aria-pressed={d.category === c.id}
                  data-testid={`setup-cat-${c.id}`}
                >
                  <CategoryIcon id={c.icon} className="h-6 w-6 text-jade-700" />
                  <span className="font-semibold">{p(c.name)}</span>
                </button>
              ))}
            </div>
            {cat && (
              <div className="mt-6">
                <p className="mb-2 text-sm font-semibold text-slate-800">{p({ en: "Specialise in", ur: "Khaas maharat" })}</p>
                <div className="flex flex-wrap gap-2">
                  {cat.subcategories.map((s) => (
                    <button key={s.id} type="button" onClick={() => set({ subcategory: s.id })} className={cx("rounded-full border px-4 py-2 text-sm font-medium", d.subcategory === s.id ? "border-jade-600 bg-jade-600 text-white" : "border-slate-300 hover:border-slate-500")} data-testid={`setup-sub-${s.id}`}>
                      {p(s.name)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {step === 2 && (
          <div className="space-y-5">
            <Field
              label={p({ en: "Your professional title", ur: "Aap ka professional title" })}
              htmlFor="fl-title"
              count={d.title.length}
              max={90}
              hint={p({ en: 'Say what you do and for whom, e.g. "Canva Designer for Cafés and Small Restaurants".', ur: 'Batayein kya karte hain aur kis ke liye, maslan "Canva Designer for Cafés and Small Restaurants".' })}
            >
              <input id="fl-title" className={inputCls()} value={d.title} maxLength={90} onChange={(e) => set({ title: e.target.value })} data-testid="setup-title" placeholder={cat ? `${p(cat.subcategories.find((s) => s.id === d.subcategory)?.name ?? cat.name)} for ...` : ""} />
            </Field>
            {d.title.length >= 5 && (
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-iris-700">Sathi</p>
                <TipList tips={titleTips} />
              </div>
            )}
          </div>
        )}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-800">{p({ en: "Your experience level", ur: "Aap ka tajurba" })}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {EXPERIENCE_LEVELS.map((x) => (
                  <button key={x.id} type="button" onClick={() => set({ experience: x.id })} className={cx("rounded-xl border p-4 text-left", d.experience === x.id ? "border-jade-600 bg-jade-50 ring-1 ring-jade-600" : "border-slate-200 hover:border-slate-400")} aria-pressed={d.experience === x.id}>
                    <span className="block font-semibold">{p(x.name)}</span>
                    <span className="mt-1 block text-xs text-slate-500">{p(x.hint)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={p({ en: "Hourly rate (USD)", ur: "Ghante ka rate (USD)" })} htmlFor="fl-rate" hint={p({ en: "New freelancers often start at $5 to $15 an hour.", ur: "Naye freelancers aksar $5 se $15 fi ghanta se shuru karte hain." })}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
                  <input id="fl-rate" type="number" min={3} max={200} inputMode="numeric" className={cx(inputCls(), "pl-7 pr-12")} value={d.hourlyRate || ""} onChange={(e) => set({ hourlyRate: Math.max(0, Math.min(200, Number(e.target.value) || 0)) })} data-testid="setup-rate" />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">/hr</span>
                </div>
              </Field>
              <Field label={p({ en: "City", ur: "Shehar" })} htmlFor="fl-city">
                <select id="fl-city" className={inputCls()} value={d.city} onChange={(e) => set({ city: e.target.value })} data-testid="setup-city">
                  <option value="">{p({ en: "Choose your city", ur: "Shehar chunein" })}</option>
                  {PK_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
        )}
        {err && <p className="mt-4 text-sm font-medium text-red-600" role="alert">{err}</p>}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
          <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
            <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Back", ur: "Wapas" })}
          </Button>
          {step < 3 ? (
            <Button onClick={() => setStep((s) => s + 1)} disabled={!can} data-testid="setup-next">
              {p({ en: "Next", ur: "Aage" })} <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button onClick={finish} disabled={!can} busy={busy} data-testid="setup-finish">
              {p({ en: "Create profile", ur: "Profile banayein" })}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

export function AvatarPicker({ value, name, onChange }: { value: FlProfile["avatar"]; name: string; onChange: (a: FlProfile["avatar"]) => void }) {
  const { p } = useApp();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {AVATARS.map((a) => (
          <button key={a.id} type="button" onClick={() => onChange({ kind: "avatar", id: a.id })} className={cx("overflow-hidden rounded-full ring-offset-2 transition", value.kind === "avatar" && value.id === a.id ? "ring-2 ring-jade-600" : "ring-1 ring-slate-200 hover:ring-slate-400")} aria-label={`Avatar ${a.id}`} aria-pressed={value.kind === "avatar" && value.id === a.id} data-testid={`avatar-${a.id}`}>
            <AvatarArt id={a.id} size={56} />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500">{p({ en: "Or your initials:", ur: "Ya aap ke initials:" })}</span>
        {AVATAR_COLORS.map((c) => (
          <button key={c} type="button" onClick={() => onChange({ kind: "initials", color: c })} className={cx("rounded-full ring-offset-2", value.kind === "initials" && value.color === c ? "ring-2 ring-jade-600" : "")} aria-label={`Initials ${c}`}>
            <Avatar choice={{ kind: "initials", color: c }} name={name || "?"} size={32} />
          </button>
        ))}
      </div>
    </div>
  );
}
