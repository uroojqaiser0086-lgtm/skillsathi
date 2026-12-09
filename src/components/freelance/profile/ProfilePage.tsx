"use client";
// The learner's freelancer profile, laid out like a real marketplace profile: header, title
// and rate, overview, portfolio, skills, work history, and a sidebar with languages, education
// and certificates. Every section has an edit button; the right column shows completeness and
// Sathi's instant checks.
import { useMemo, useState } from "react";
import { Award, BadgeCheck, Briefcase, Clock, GraduationCap, Languages, MapPin, Pencil, Plus, Sparkles } from "lucide-react";
import { EXPERIENCE_LEVELS, LANGUAGE_LEVELS, getArt, getCategory, getSubcategory } from "@content/freelance";
import { checkProfile } from "@/lib/freelance/profileCheck";
import { FL_XP } from "@/lib/freelance/xp";
import { useApp } from "../../AppProvider";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { SampleArt } from "../SampleArt";
import { ProfileEditor, type Section } from "./ProfileEditors";
import { ProfileSetup } from "./ProfileSetup";
import { Avatar, Button, Card, EmptyState, ErrorBox, Modal, PageLoading, Pill, ScoreRing, SkillChip, TipList, cx } from "../ui";

export function ProfilePage() {
  const { p } = useApp();
  const { state, error, reload, openSathi } = useFreelance();
  const [edit, setEdit] = useState<{ section: Section; item?: string } | null>(null);
  const [viewItem, setViewItem] = useState<string | null>(null);
  const profile = state?.profile ?? null;
  useSathiPage({ page: "profile", profile: profile ?? undefined });
  const report = useMemo(() => (profile ? checkProfile(profile) : null), [profile]);

  if (error && !state) return <ErrorBox message={error} onRetry={reload} />;
  if (!state) return <PageLoading />;
  if (!profile) return <ProfileSetup />;
  const r = report!;
  const sub = getSubcategory(profile.category, profile.subcategory);
  const cat = getCategory(profile.category);
  const exp = EXPERIENCE_LEVELS.find((x) => x.id === profile.experience);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" }).format(new Date());
  const pen = (section: Section, label: string, item?: string) => (
    <button type="button" onClick={() => setEdit({ section, item })} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 text-jade-700 transition hover:border-jade-600 hover:bg-jade-50" aria-label={label} data-testid={`edit-${section}`}>
      <Pencil className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
  const item = profile.portfolio.find((x) => x.id === viewItem);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="overflow-hidden" data-testid="profile-view">
        {/* Header */}
        <div className="flex flex-col gap-5 border-b border-slate-200 p-6 sm:flex-row sm:items-center sm:p-8">
          <Avatar choice={profile.avatar} name={profile.displayName} size={96} online />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-extrabold sm:text-3xl" data-testid="profile-name">
                {profile.displayName}
              </h1>
              <BadgeCheck className="h-6 w-6 shrink-0 text-jade-600" aria-label="Identity verified (simulated)" />
              {pen("intro", p({ en: "Edit name, photo and location", ur: "Naam, photo aur location edit karein" }))}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" aria-hidden /> {profile.city ? `${profile.city}, Pakistan` : p({ en: "Add your city", ur: "Shehar likhein" })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" aria-hidden /> {time} {p({ en: "local time", ur: "maqami waqt" })}
              </span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Pill tone="jade">{p({ en: "Available now", ur: "Abhi available" })}</Pill>
              {exp && <Pill>{p(exp.name)}</Pill>}
              <Pill tone="iris">{p({ en: "Rising Talent (simulated)", ur: "Rising Talent (simulated)" })}</Pill>
            </div>
          </div>
        </div>

        {/* Title, rate, overview */}
        <div className="border-b border-slate-200 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold sm:text-2xl" data-testid="profile-title">
                  {profile.title || <span className="text-slate-400">{p({ en: "Add a professional title", ur: "Professional title likhein" })}</span>}
                </h2>
                {pen("title", p({ en: "Edit title and niche", ur: "Title aur niche edit karein" }))}
              </div>
              {cat && (
                <p className="mt-1 text-sm text-slate-500">
                  {p(cat.name)}
                  {sub && ` · ${p(sub.name)}`}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xl font-bold">{profile.hourlyRate ? `$${profile.hourlyRate.toFixed(2)}/hr` : "-"}</span>
              {pen("rate", p({ en: "Edit rate", ur: "Rate edit karein" }))}
            </div>
          </div>
          <div className="mt-5 flex items-start gap-3">
            <div className="min-w-0 flex-1 whitespace-pre-line text-[15px] leading-relaxed text-slate-700" data-testid="profile-overview">
              {profile.overview || <span className="text-slate-400">{p({ en: "Write an overview: what you do for clients, how you work, and proof.", ur: "Overview likhein: clients ke liye kya karte hain, kaise kaam karte hain, aur saboot." })}</span>}
            </div>
            {pen("overview", p({ en: "Edit overview", ur: "Overview edit karein" }))}
          </div>
        </div>

        {/* Portfolio */}
        <div className="border-b border-slate-200 p-6 sm:p-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {p({ en: "Portfolio", ur: "Portfolio" })} <span className="text-base font-normal text-slate-400">({profile.portfolio.length})</span>
            </h2>
            {profile.portfolio.length < 8 && (
              <button type="button" onClick={() => setEdit({ section: "portfolio" })} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-jade-700 hover:border-jade-600 hover:bg-jade-50" aria-label={p({ en: "Add a project", ur: "Project shamil karein" })} data-testid="add-portfolio">
                <Plus className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
          {profile.portfolio.length === 0 ? (
            <button type="button" onClick={() => setEdit({ section: "portfolio" })} className="flex w-full flex-col items-center rounded-xl border-2 border-dashed border-slate-300 py-10 text-center hover:border-jade-500 hover:bg-jade-50/40">
              <Plus className="h-8 w-8 text-jade-600" aria-hidden />
              <span className="mt-2 font-semibold">{p({ en: "Add your first project", ur: "Apna pehla project shamil karein" })}</span>
              <span className="mt-1 text-sm text-slate-500">{p({ en: "Projects are what clients look at most.", ur: "Clients sab se zyada projects dekhte hain." })}</span>
            </button>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {profile.portfolio.map((x) => (
                <div key={x.id} className="group">
                  <button type="button" onClick={() => setViewItem(x.id)} className="block w-full overflow-hidden rounded-lg border border-slate-200 transition group-hover:shadow-md" data-testid="portfolio-item">
                    {x.artId ? <SampleArt id={x.artId} className="block aspect-[3/2] w-full transition duration-300 group-hover:scale-[1.03]" /> : <div className="flex aspect-[3/2] items-center justify-center bg-slate-100 text-sm text-slate-400">{p({ en: "No image", ur: "Image nahi" })}</div>}
                  </button>
                  <div className="mt-2 flex items-start justify-between gap-2">
                    <button type="button" onClick={() => setViewItem(x.id)} className="text-left text-[15px] font-semibold text-jade-800 underline-offset-2 hover:underline">
                      {x.title || p({ en: "Untitled project", ur: "Be-naam project" })}
                    </button>
                    {pen("portfolio", p({ en: "Edit project", ur: "Project edit karein" }), x.id)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Skills */}
        <div className="border-b border-slate-200 p-6 sm:p-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">{p({ en: "Skills", ur: "Skills" })}</h2>
            {pen("skills", p({ en: "Edit skills", ur: "Skills edit karein" }))}
          </div>
          <div className="flex flex-wrap gap-2" data-testid="profile-skills">
            {profile.skills.length ? profile.skills.map((s) => <SkillChip key={s}>{s}</SkillChip>) : <p className="text-sm text-slate-400">{p({ en: "Add 3 to 10 skills clients search for.", ur: "3 se 10 skills shamil karein jo clients search karte hain." })}</p>}
          </div>
        </div>

        {/* Work history (future Lab features) */}
        <div className="p-6 sm:p-8">
          <h2 className="mb-3 text-xl font-bold">{p({ en: "Work history", ur: "Kaam ki tareekh" })}</h2>
          <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
            <Briefcase className="h-8 w-8 shrink-0 text-slate-300" aria-hidden />
            <p>
              {p({
                en: "No completed jobs yet. When you win a simulated client in later Lab activities, finished projects, earnings and client reviews will show here.",
                ur: "Abhi koi mukammal job nahi. Aage ke Lab activities mein simulated client jeetne par mukammal projects, kamai aur client reviews yahan nazar aayenge.",
              })}
            </p>
          </div>
        </div>
      </Card>

      {/* Sidebar */}
      <div className="space-y-6">
        <Card className="p-5" data-testid="profile-completeness">
          <div className="flex items-center gap-4">
            <ScoreRing value={r.completeness} label="%" />
            <div>
              <p className="font-bold">{p({ en: "Profile completeness", ur: "Profile kitni mukammal" })}</p>
              <p className="text-sm text-slate-500">
                {r.completeness >= FL_XP.profileThreshold
                  ? p({ en: "Looking good. Keep it sharp.", ur: "Achhi lag rahi hai. Behtar karte rahein." })
                  : p({ en: `Reach ${FL_XP.profileThreshold}% to earn ${FL_XP.profileComplete} XP.`, ur: `${FL_XP.profileThreshold}% tak pohanch kar ${FL_XP.profileComplete} XP kamayein.` })}
              </p>
            </div>
          </div>
          <ul className="mt-4 space-y-1.5">
            {r.sections.map((s) => (
              <li key={s.id} className="flex items-center justify-between text-sm">
                <span className={cx("flex items-center gap-2", s.points >= s.max ? "text-slate-700" : "text-slate-500")}>
                  <span className={cx("h-2 w-2 rounded-full", s.points >= s.max ? "bg-jade-500" : s.points > 0 ? "bg-amber-400" : "bg-slate-300")} aria-hidden />
                  {p(s.label)}
                </span>
                <span className="tabular-nums text-slate-400">
                  {s.points}/{s.max}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5" data-testid="profile-sathi">
          <div className="mb-3 flex items-center justify-between">
            <p className="flex items-center gap-2 font-bold">
              <Sparkles className="h-4 w-4 text-iris-600" aria-hidden /> {p({ en: "Sathi's suggestions", ur: "Sathi ke mashwaray" })}
            </p>
            <span className="text-xs font-semibold text-slate-500">{p({ en: "Positioning", ur: "Positioning" })} {r.quality}/100</span>
          </div>
          <TipList tips={r.tips.filter((t) => t.kind !== "good").slice(0, 6)} empty={{ en: "Nothing to fix. Nice work.", ur: "Theek karne ko kuch nahi. Shabash." }} testId="profile-tips" />
          <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={() => openSathi(p({ en: "Review my whole profile. How would a client see my positioning, and what should I change first?", ur: "Meri poori profile review karein. Client meri positioning kaise dekhega, aur pehle kya badlun?" }))}>
            <Sparkles className="h-4 w-4 text-iris-600" aria-hidden /> {p({ en: "Ask Sathi for a full review", ur: "Sathi se poora review lein" })}
          </Button>
        </Card>

        <Card className="p-5">
          <SideHead icon={Languages} title={p({ en: "Languages", ur: "Zubanein" })} action={pen("languages", p({ en: "Edit languages", ur: "Zubanein edit karein" }))} />
          <ul className="space-y-1 text-sm">
            {profile.languages.map((l) => (
              <li key={l.name}>
                <span className="font-semibold">{l.name}:</span> <span className="text-slate-600">{p(LANGUAGE_LEVELS.find((x) => x.id === l.level)!.name)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <SideHead icon={GraduationCap} title={p({ en: "Education", ur: "Taleem" })} action={pen("education", p({ en: "Edit education", ur: "Taleem edit karein" }))} />
          {profile.education.length ? (
            <ul className="space-y-3 text-sm">
              {profile.education.map((e) => (
                <li key={e.id}>
                  <p className="font-semibold">{e.school}</p>
                  <p className="text-slate-600">{[e.degree, e.field].filter(Boolean).join(", ")}</p>
                  {(e.from || e.to) && <p className="text-xs text-slate-400">{[e.from, e.to].filter(Boolean).join(" to ")}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">{p({ en: "Add your degree or college.", ur: "Apni degree ya college likhein." })}</p>
          )}
        </Card>
        <Card className="p-5">
          <SideHead icon={Award} title={p({ en: "Certifications", ur: "Certificates" })} action={pen("certs", p({ en: "Edit certificates", ur: "Certificates edit karein" }))} />
          {profile.certifications.length ? (
            <ul className="space-y-2 text-sm">
              {profile.certifications.map((c) => (
                <li key={c.id}>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-slate-500">
                    {c.issuer}
                    {c.year ? ` · ${c.year}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">{p({ en: "A course certificate shows you keep learning.", ur: "Course certificate dikhata hai ke aap seekhte rehte hain." })}</p>
          )}
        </Card>
      </div>

      {edit && <ProfileEditor key={`${edit.section}-${edit.item}`} section={edit.section} item={edit.item} onClose={() => setEdit(null)} />}
      {item && (
        <Modal open onClose={() => setViewItem(null)} title={item.title} wide>
          {item.artId && <SampleArt id={item.artId} className="block aspect-[3/2] w-full rounded-lg border border-slate-200" />}
          <div className="mt-4 flex flex-wrap gap-2">
            {item.role && <Pill tone="jade">{item.role}</Pill>}
            {item.artId && <Pill>{getArt(item.artId)?.title}</Pill>}
          </div>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{item.description || p({ en: "No description yet.", ur: "Abhi tafseel nahi." })}</p>
        </Modal>
      )}
    </div>
  );
}

function SideHead({ icon: Icon, title, action }: { icon: typeof Award; title: string; action: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <p className="flex items-center gap-2 font-bold">
        <Icon className="h-4 w-4 text-slate-500" aria-hidden /> {title}
      </p>
      {action}
    </div>
  );
}

export { EmptyState };
