"use client";
// Create or edit a gig in five steps, like the Fiverr gig editor: Overview, Pricing,
// Gallery, FAQ & Requirements, Publish. Each "Save & continue" saves a draft; publishing
// needs no blocking errors. Sathi's checks for the current step sit on the right.
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, ChevronRight, Lightbulb, PartyPopper, Plus, Sparkles, Trash2, X } from "lucide-react";
import { ART, CATEGORIES, getArt, getCategory, getSubcategory } from "@content/freelance";
import { LIMITS, PACKAGE_IDS, UNLIMITED_REVISIONS, emptyGig, newId, type FlGig, type FlPackage, type PackageId } from "@/lib/freelance/model";
import { checkGig, GIG_STEPS, PACKAGE_LABEL, stepErrors, type GigStep } from "@/lib/freelance/gigCheck";
import { FL_XP } from "@/lib/freelance/xp";
import { useApp } from "../../AppProvider";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { SampleArt } from "../SampleArt";
import { GigCard, GigPage } from "./GigView";
import { Button, Card, EmptyState, Field, LinkButton, PageLoading, ScoreRing, TipList, cx, inputCls } from "../ui";

const STEP_LABEL: Record<GigStep, { en: string; ur: string }> = {
  overview: { en: "Overview", ur: "Overview" },
  pricing: { en: "Pricing", ur: "Pricing" },
  gallery: { en: "Gallery", ur: "Gallery" },
  extras: { en: "FAQ & Requirements", ur: "FAQ aur Requirements" },
  publish: { en: "Publish", ur: "Publish" },
};

export function GigWizard({ id }: { id?: string }) {
  const { p } = useApp();
  const router = useRouter();
  const { state, gigAction, toast, openSathi } = useFreelance();
  // A new gig gets its id on the first save; later saves update that same gig.
  const [gid, setGid] = useState<string | undefined>(id);
  const existing = gid ? state?.gigs.find((g) => g.id === gid) : undefined;
  const [gig, setGig] = useState<FlGig | null>(null);
  const [step, setStep] = useState<GigStep>("overview");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tried, setTried] = useState<Set<GigStep>>(new Set());
  const [published, setPublished] = useState<{ id: string; xp: number } | null>(null);
  useSathiPage({ page: "gig", gig: gig ?? undefined });

  useEffect(() => {
    if (gig || !state) return;
    if (existing) setGig(structuredClone(existing.gig));
    else if (!id) setGig({ ...emptyGig(), category: state.profile?.category ?? "", subcategory: state.profile?.subcategory ?? "" });
  }, [state, existing, id, gig]);

  const report = useMemo(() => (gig ? checkGig(gig) : null), [gig]);
  if (!state) return <PageLoading />;
  if (id && !existing && !published) return <EmptyState icon={<AlertCircle className="h-6 w-6" aria-hidden />} title={p({ en: "Gig not found", ur: "Gig nahi mili" })} action={<LinkButton href="/freelance/gigs">{p({ en: "My gigs", ur: "Meri gigs" })}</LinkButton>} />;
  if (!state.profile)
    return (
      <EmptyState
        icon={<Sparkles className="h-6 w-6" aria-hidden />}
        title={p({ en: "Create your profile first", ur: "Pehle profile banayein" })}
        body={p({ en: "Your gig page shows your name, photo and overview as the seller, so set up your profile before your first gig.", ur: "Gig page par seller ke tor par aap ka naam, photo aur overview dikhta hai, is liye pehli gig se pehle profile banayein." })}
        action={<LinkButton href="/freelance/profile">{p({ en: "Create profile", ur: "Profile banayein" })}</LinkButton>}
      />
    );
  if (!gig || !report) return <PageLoading />;
  if (published) return <Published id={published.id} xp={published.xp} />;

  const set = (patch: Partial<FlGig>) => setGig((g) => (g ? { ...g, ...patch } : g));
  const idx = GIG_STEPS.indexOf(step);
  const errs = (s: GigStep) => (tried.has(s) ? stepErrors(report, s) : []);
  const fieldErr = (s: GigStep, f: string) => errs(s).find((e) => e.field === f || e.field.startsWith(f + "."));

  async function save(next?: GigStep) {
    setErr(null);
    const blocking = step !== "publish" ? stepErrors(report!, step) : [];
    if (next && GIG_STEPS.indexOf(next) > idx && blocking.length) {
      setTried((t) => new Set(t).add(step));
      return setErr(p(blocking[0].text));
    }
    setBusy(true);
    const r = await gigAction({ action: "save", id: existing?.id, gig });
    setBusy(false);
    if (!r.ok) return setErr(p(r.message));
    if (!gid && r.record) {
      setGid(r.record.id);
    }
    if (next) {
      setStep(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else toast("success", p({ en: "Draft saved", ur: "Draft save ho gaya" }));
  }

  async function publish() {
    setTried(new Set(GIG_STEPS));
    if (report!.errors.length) return setErr(p(report!.errors[0].text));
    setBusy(true);
    setErr(null);
    let target = existing?.id;
    if (!target) {
      const s = await gigAction({ action: "save", gig });
      if (!s.ok || !s.record) {
        setBusy(false);
        return setErr(s.ok ? null : p(s.message));
      }
      target = s.record.id;
      setGid(target);
    } else {
      const s = await gigAction({ action: "save", id: target, gig });
      if (!s.ok) {
        setBusy(false);
        return setErr(p(s.message));
      }
    }
    const r = await gigAction({ action: "publish", id: target });
    setBusy(false);
    if (!r.ok) return setErr(p(r.message));
    setPublished({ id: target, xp: r.xpAwarded });
    window.scrollTo({ top: 0 });
  }

  const stepTips = report.tips.filter((t) => (step === "publish" ? t.kind !== "good" : t.step === step));

  return (
    <div>
      {/* Progress */}
      <div className="-mx-4 mb-6 border-b border-slate-200 bg-white px-4 sm:-mx-6 sm:px-6">
        <ol className="mx-auto flex max-w-[1320px] gap-1 overflow-x-auto py-3" aria-label={p({ en: "Gig steps", ur: "Gig ke marahil" })}>
          {GIG_STEPS.map((s, i) => {
            const done = i < idx || (i !== idx && stepErrors(report, s).length === 0 && s !== "publish" && i < idx);
            return (
              <li key={s} className="flex shrink-0 items-center">
                <button type="button" onClick={() => (i <= idx ? setStep(s) : save(s))} className={cx("flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold transition", i === idx ? "text-slate-900" : "text-slate-500 hover:text-slate-800")} aria-current={i === idx ? "step" : undefined} data-testid={`gstep-${s}`}>
                  <span className={cx("flex h-6 w-6 items-center justify-center rounded-full text-xs", done ? "bg-jade-600 text-white" : i === idx ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-600")}>{done ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}</span>
                  {p(STEP_LABEL[s])}
                </button>
                {i < GIG_STEPS.length - 1 && <ChevronRight className="mx-1 h-4 w-4 text-slate-300" aria-hidden />}
              </li>
            );
          })}
        </ol>
      </div>

      <div className={cx("grid gap-6", step === "publish" ? "" : "lg:grid-cols-[minmax(0,1fr)_320px]")}>
        <div className="min-w-0">
          {step === "overview" && (
            <Card className="space-y-8 p-6 sm:p-8" data-testid="gig-overview">
              <Row title={p({ en: "Gig title", ur: "Gig title" })} hint={p({ en: "As your gig storefront, your title is the most important place to include keywords buyers search for.", ur: "Title woh jagah hai jahan buyers ke search wale alfaaz zaroor hon." })}>
                <Field label="" htmlFor="g-title" count={gig.title.length} max={LIMITS.gigTitle} error={fieldErr("overview", "title") && p(fieldErr("overview", "title")!.text)}>
                  <textarea id="g-title" rows={2} maxLength={LIMITS.gigTitle} className={cx(inputCls(!!fieldErr("overview", "title")), "resize-none text-lg")} placeholder="I will ..." value={gig.title} onChange={(e) => set({ title: e.target.value.replace(/\n/g, " ") })} data-testid="g-title" />
                </Field>
              </Row>
              <Row title={p({ en: "Category", ur: "Category" })} hint={p({ en: "Choose the category and subcategory most suitable for your gig.", ur: "Apni gig ke liye sab se munasib category aur subcategory chunein." })}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select className={inputCls(!!fieldErr("overview", "category"))} value={gig.category} onChange={(e) => set({ category: e.target.value, subcategory: "", tags: [] })} aria-label={p({ en: "Category", ur: "Category" })} data-testid="g-cat">
                    <option value="">{p({ en: "Select a category", ur: "Category chunein" })}</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {p(c.name)}
                      </option>
                    ))}
                  </select>
                  <select className={inputCls(!!fieldErr("overview", "category"))} value={gig.subcategory} onChange={(e) => set({ subcategory: e.target.value })} disabled={!gig.category} aria-label={p({ en: "Subcategory", ur: "Subcategory" })} data-testid="g-sub">
                    <option value="">{p({ en: "Select a subcategory", ur: "Subcategory chunein" })}</option>
                    {getCategory(gig.category)?.subcategories.map((s) => (
                      <option key={s.id} value={s.id}>
                        {p(s.name)}
                      </option>
                    ))}
                  </select>
                </div>
                {fieldErr("overview", "category") && <p className="mt-1.5 text-xs font-medium text-red-600">{p(fieldErr("overview", "category")!.text)}</p>}
              </Row>
              <Row title={p({ en: "Search tags", ur: "Search tags" })} hint={p({ en: "Tag your gig with words buyers would use. Up to 5, using letters and numbers only.", ur: "Woh alfaaz tag karein jo buyers use karenge. 5 tak." })}>
                <TagInput tags={gig.tags} onChange={(tags) => set({ tags })} ideas={getSubcategory(gig.category, gig.subcategory)?.tagIdeas ?? []} error={fieldErr("overview", "tags") && p(fieldErr("overview", "tags")!.text)} />
              </Row>
              <Row title={p({ en: "Description", ur: "Description" })} hint={p({ en: "Briefly describe your gig: what you offer, what's included, why you, and what you need from the buyer.", ur: "Mukhtasar batayein: kya offer hai, kya shamil hai, aap kyun, aur buyer se kya chahiye." })}>
                <Field label="" htmlFor="g-desc" count={gig.description.length} max={LIMITS.gigDesc} error={fieldErr("overview", "description") && p(fieldErr("overview", "description")!.text)}>
                  <textarea id="g-desc" rows={12} maxLength={LIMITS.gigDesc} className={cx(inputCls(!!fieldErr("overview", "description")), "resize-y leading-relaxed")} value={gig.description} onChange={(e) => set({ description: e.target.value })} data-testid="g-desc" placeholder={"What you get:\n- ...\n- ...\n\nWhy work with me: ..."} />
                </Field>
              </Row>
            </Card>
          )}

          {step === "pricing" && <Pricing gig={gig} set={set} errs={errs("pricing")} />}

          {step === "gallery" && (
            <Card className="space-y-6 p-6 sm:p-8" data-testid="gig-gallery">
              <div>
                <h2 className="text-xl font-bold">{p({ en: "Showcase your services in a gig gallery", ur: "Gig gallery mein apni services dikhayein" })}</h2>
                <p className="mt-1 text-sm text-slate-500">{p({ en: `Choose up to ${LIMITS.gallery} images. The first one is your cover, shown in search results. Sample images stand in for your own work in the Lab.`, ur: `${LIMITS.gallery} tak images chunein. Pehli cover hai, jo search results mein dikhti hai. Lab mein sample images aap ke kaam ki jagah hain.` })}</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {Array.from({ length: LIMITS.gallery }, (_, i) => {
                  const a = gig.gallery[i];
                  return (
                    <div key={i} className={cx("relative overflow-hidden rounded-lg border-2", a ? "border-slate-200" : "border-dashed border-slate-300")}>
                      {a ? <SampleArt id={a} className="block aspect-[3/2] w-full" /> : <div className="flex aspect-[3/2] items-center justify-center text-xs text-slate-400">{i === 0 ? p({ en: "Cover image", ur: "Cover image" }) : p({ en: "Empty", ur: "Khali" })}</div>}
                      {i === 0 && a && <span className="absolute left-2 top-2 rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">{p({ en: "Cover", ur: "Cover" })}</span>}
                      {a && (
                        <button type="button" onClick={() => set({ gallery: gig.gallery.filter((x) => x !== a) })} className="absolute right-2 top-2 rounded-full bg-white/95 p-1 shadow" aria-label={p({ en: "Remove image", ur: "Tasveer hatayein" })}>
                          <X className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {fieldErr("gallery", "gallery") && <p className="text-sm font-medium text-red-600">{p(fieldErr("gallery", "gallery")!.text)}</p>}
              <div>
                <p className="mb-3 text-sm font-semibold">{p({ en: "Sample images", ur: "Sample images" })}</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[...ART].sort((a, b) => Number(b.category === gig.category) - Number(a.category === gig.category)).map((a) => {
                    const on = gig.gallery.includes(a.id);
                    return (
                      <button key={a.id} type="button" onClick={() => set({ gallery: on ? gig.gallery.filter((x) => x !== a.id) : gig.gallery.length < LIMITS.gallery ? [...gig.gallery, a.id] : gig.gallery })} className={cx("overflow-hidden rounded-lg text-left ring-offset-2 transition", on ? "ring-2 ring-jade-600" : "ring-1 ring-slate-200 hover:ring-slate-400")} aria-pressed={on} data-testid={`g-art-${a.id}`}>
                        <SampleArt id={a.id} className="block aspect-[3/2] w-full" />
                        <span className="block truncate px-2 py-1.5 text-xs text-slate-600">{a.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid items-start gap-6 border-t border-slate-100 pt-6 sm:grid-cols-[240px_1fr]">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{p({ en: "How buyers see it in search", ur: "Search mein buyers kaise dekhenge" })}</p>
                  <GigCard gig={gig} profile={state.profile} />
                </div>
                <ul className="space-y-2 text-sm text-slate-600">
                  {[
                    { en: "Show the finished result, not a generic stock photo.", ur: "Mukammal kaam dikhayein, aam stock photo nahi." },
                    { en: "Keep text on images short and readable on a phone.", ur: "Images par text chhota aur phone par parhne layak rakhein." },
                    { en: "Every image should match the service in this gig.", ur: "Har image isi gig ki service se milni chahiye." },
                    { en: "On real platforms, only use work you have the right to show.", ur: "Asal platforms par sirf woh kaam dikhayein jis ka aap ko haq ho." },
                  ].map((t, i) => (
                    <li key={i} className="flex gap-2">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-iris-500" aria-hidden /> {p(t)}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          )}

          {step === "extras" && <Extras gig={gig} set={set} errs={errs("extras")} />}

          {step === "publish" && (
            <div className="space-y-6">
              <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8" data-testid="gig-publish">
                <ScoreRing value={report.score} size={84} label={p({ en: "score", ur: "score" })} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-bold">{report.errors.length ? p({ en: "Almost there", ur: "Taqreeban tayyar" }) : p({ en: "Ready to publish", ur: "Publish ke liye tayyar" })}</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {report.errors.length
                      ? p({ en: `Fix ${report.errors.length} item${report.errors.length === 1 ? "" : "s"} below before publishing.`, ur: `Publish se pehle neeche ${report.errors.length} cheezein theek karein.` })
                      : p({ en: `Publishing makes your gig live inside the Freelancing Lab (nothing is posted to Fiverr). First publish of up to 3 gigs earns ${FL_XP.gigPublished} XP each.`, ur: `Publish se gig Freelancing Lab ke andar live ho jati hai (Fiverr par kuch post nahi hota). 3 gigs tak pehli dafa publish par ${FL_XP.gigPublished} XP.` })}
                  </p>
                  {report.errors.length > 0 && (
                    <ul className="mt-3 space-y-1.5 text-sm" data-testid="publish-errors">
                      {report.errors.map((e, i) => (
                        <li key={i}>
                          <button type="button" onClick={() => setStep(e.step)} className="flex items-start gap-2 text-left text-red-700 hover:underline">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span>{p(e.text)} <span className="text-slate-400">({p(STEP_LABEL[e.step])})</span></span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <Button size="lg" onClick={publish} busy={busy} disabled={report.errors.length > 0} data-testid="publish-btn">
                  {existing?.status === "published" ? p({ en: "Save live gig", ur: "Live gig save karein" }) : p({ en: "Publish gig", ur: "Gig publish karein" })}
                </Button>
              </Card>
              {err && <p className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{err}</p>}
              <SathiBox tips={stepTips} score={report.score} onAsk={() => openSathi(p({ en: "Review my whole gig before I publish: title, description, packages and pricing. What would a buyer think?", ur: "Publish se pehle meri poori gig review karein: title, description, packages aur pricing. Buyer kya sochega?" }))} />
              <Card className="p-5 sm:p-8">
                <p className="mb-5 text-xs font-bold uppercase tracking-wide text-slate-500">{p({ en: "Preview: your gig page", ur: "Preview: aap ka gig page" })}</p>
                <GigPage gig={gig} profile={state.profile} />
              </Card>
            </div>
          )}

          {step !== "publish" && (
            <>
              {err && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{err}</p>}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <Button variant="ghost" onClick={() => (idx > 0 ? setStep(GIG_STEPS[idx - 1]) : router.push("/freelance/gigs"))}>
                  {idx > 0 ? p({ en: "Back", ur: "Wapas" }) : p({ en: "Cancel", ur: "Cancel" })}
                </Button>
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => save()} busy={busy} data-testid="save-draft">
                    {p({ en: "Save draft", ur: "Draft save karein" })}
                  </Button>
                  <Button onClick={() => save(GIG_STEPS[idx + 1])} busy={busy} data-testid="save-continue">
                    {p({ en: "Save & continue", ur: "Save karein aur aage" })}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        {step !== "publish" && (
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <SathiBox tips={stepTips} score={report.score} onAsk={() => openSathi(step === "pricing" ? p({ en: "Are my three packages priced and differentiated well for a new seller?", ur: "Kya naye seller ke liye mere teen packages ki pricing aur farq theek hai?" }) : step === "overview" ? p({ en: "Is my gig title and description good for search and convincing to buyers?", ur: "Kya mera gig title aur description search ke liye achha aur buyers ke liye pur-asar hai?" }) : "")} />
          </aside>
        )}
      </div>
    </div>
  );
}

function SathiBox({ tips, score, onAsk }: { tips: ReturnType<typeof checkGig>["tips"]; score: number; onAsk: () => void }) {
  const { p } = useApp();
  return (
    <Card className="p-5" data-testid="gig-sathi">
      <div className="mb-4 flex items-center justify-between">
        <p className="flex items-center gap-2 font-bold">
          <Sparkles className="h-4 w-4 text-iris-600" aria-hidden /> {p({ en: "Sathi checks", ur: "Sathi checks" })}
        </p>
        <span className="text-sm font-semibold text-slate-500" data-testid="gig-score">
          {p({ en: "Gig score", ur: "Gig score" })} {score}
        </span>
      </div>
      <TipList tips={tips} empty={{ en: "Fill in this step to see feedback.", ur: "Feedback ke liye yeh step bharein." }} />
      <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={onAsk} data-testid="gig-ask-sathi">
        <Sparkles className="h-4 w-4 text-iris-600" aria-hidden /> {p({ en: "Ask Sathi about this step", ur: "Is step par Sathi se poochein" })}
      </Button>
    </Card>
  );
}

function Row({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">{hint}</p>
      </div>
      <div>{children}</div>
    </div>
  );
}

function TagInput({ tags, onChange, ideas, error }: { tags: string[]; onChange: (t: string[]) => void; ideas: string[]; error?: string | false }) {
  const { p } = useApp();
  const [v, setV] = useState("");
  const add = (t: string) => {
    const x = t.trim().toLowerCase().replace(/[^a-z0-9 ]/g, "").slice(0, LIMITS.tag);
    if (x && !tags.includes(x) && tags.length < LIMITS.tags) onChange([...tags, x]);
  };
  return (
    <div>
      <div className={cx("flex min-h-12 flex-wrap items-center gap-2 rounded-lg border bg-white p-2", error ? "border-red-400" : "border-slate-300")}>
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-md bg-slate-100 py-1 pl-2.5 pr-1 text-sm font-medium">
            {t}
            <button type="button" onClick={() => onChange(tags.filter((x) => x !== t))} className="rounded p-0.5 hover:bg-slate-200" aria-label={`Remove ${t}`}>
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </span>
        ))}
        {tags.length < LIMITS.tags && (
          <input
            value={v}
            onChange={(e) => setV(e.target.value)}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === ",") && v.trim()) {
                e.preventDefault();
                add(v);
                setV("");
              }
            }}
            onBlur={() => {
              if (v.trim()) {
                add(v);
                setV("");
              }
            }}
            className="min-w-[140px] flex-1 px-1 py-1 text-sm outline-none"
            placeholder={p({ en: "Type a tag and press Enter", ur: "Tag likh kar Enter dabayein" })}
            data-testid="g-tag-input"
            aria-label="Tag"
          />
        )}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">{tags.length}/{LIMITS.tags} {p({ en: "tags", ur: "tags" })}</p>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
      {ideas.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500">{p({ en: "Ideas:", ur: "Mashwaray:" })}</span>
          {ideas
            .filter((i) => !tags.includes(i))
            .map((i) => (
              <button key={i} type="button" onClick={() => add(i)} className="rounded-full border border-slate-300 px-2.5 py-0.5 text-xs text-slate-600 hover:border-jade-600 hover:text-jade-700" data-testid="g-tag-idea">
                + {i}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function Pricing({ gig, set, errs }: { gig: FlGig; set: (p: Partial<FlGig>) => void; errs: ReturnType<typeof stepErrors> }) {
  const { p } = useApp();
  const sub = getSubcategory(gig.category, gig.subcategory);
  const features = Array.from(new Set([...(sub?.features ?? []), ...PACKAGE_IDS.flatMap((id) => gig.packages[id].features)]));
  const [custom, setCustom] = useState("");
  const [mob, setMob] = useState<PackageId>("basic");
  const upd = (id: PackageId, patch: Partial<FlPackage>) => set({ packages: { ...gig.packages, [id]: { ...gig.packages[id], ...patch } } });
  const err = (f: string) => errs.find((e) => e.field === f);
  const cell = "border-t border-slate-200 p-2 align-top";

  const editor = (id: PackageId) => (
    <>
      <input className={cx(inputCls(!!err(`${id}.name`)), "text-sm")} placeholder={p({ en: "Name your package", ur: "Package ka naam" })} maxLength={LIMITS.pkgName} value={gig.packages[id].name} onChange={(e) => upd(id, { name: e.target.value })} aria-label={`${id} name`} data-testid={`pk-${id}-name`} />
      <textarea rows={3} className={cx(inputCls(!!err(`${id}.description`)), "mt-2 resize-none text-sm")} placeholder={p({ en: "Describe the details of your offering", ur: "Apni offering ki tafseel" })} maxLength={LIMITS.pkgDesc} value={gig.packages[id].description} onChange={(e) => upd(id, { description: e.target.value })} aria-label={`${id} description`} data-testid={`pk-${id}-desc`} />
    </>
  );
  const delivery = (id: PackageId) => (
    <select className={cx(inputCls(), "text-sm")} value={gig.packages[id].deliveryDays} onChange={(e) => upd(id, { deliveryDays: Number(e.target.value) })} aria-label={`${id} delivery`} data-testid={`pk-${id}-days`}>
      {[1, 2, 3, 4, 5, 6, 7, 10, 14, 21, 30].map((d) => (
        <option key={d} value={d}>
          {p({ en: `${d} day${d === 1 ? "" : "s"} delivery`, ur: `${d} din delivery` })}
        </option>
      ))}
    </select>
  );
  const revisions = (id: PackageId) => (
    <select className={cx(inputCls(), "text-sm")} value={gig.packages[id].revisions} onChange={(e) => upd(id, { revisions: Number(e.target.value) })} aria-label={`${id} revisions`}>
      {[0, 1, 2, 3, 4, 5, 10, UNLIMITED_REVISIONS].map((r) => (
        <option key={r} value={r}>
          {r === UNLIMITED_REVISIONS ? p({ en: "Unlimited", ur: "Unlimited" }) : p({ en: `${r} revision${r === 1 ? "" : "s"}`, ur: `${r} revisions` })}
        </option>
      ))}
    </select>
  );
  const price = (id: PackageId) => (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
      <input type="number" min={5} max={LIMITS.priceMax} className={cx(inputCls(!!err(`${id}.price`) || !!err("ladder")), "pl-7 text-sm")} value={gig.packages[id].price || ""} onChange={(e) => upd(id, { price: Math.max(0, Math.min(LIMITS.priceMax, Math.round(Number(e.target.value) || 0))) })} aria-label={`${id} price`} data-testid={`pk-${id}-price`} />
    </div>
  );
  const featureBox = (id: PackageId, f: string) => (
    <label className="flex cursor-pointer items-center justify-center p-1">
      <input type="checkbox" className="h-4 w-4 accent-jade-600" checked={gig.packages[id].features.includes(f)} onChange={(e) => upd(id, { features: e.target.checked ? [...gig.packages[id].features, f].slice(0, LIMITS.pkgFeatures) : gig.packages[id].features.filter((x) => x !== f) })} aria-label={`${id}: ${f}`} data-testid={`pk-${id}-f-${features.indexOf(f)}`} />
    </label>
  );

  return (
    <Card className="p-6 sm:p-8" data-testid="gig-pricing">
      <h2 className="text-xl font-bold">{p({ en: "Scope & pricing", ur: "Scope aur pricing" })}</h2>
      <p className="mt-1 text-sm text-slate-500">
        {sub
          ? p({ en: `New sellers in ${sub.name.en} usually charge $${sub.priceGuide.basic[0]} to $${sub.priceGuide.basic[1]} for Basic and $${sub.priceGuide.premium[0]} to $${sub.priceGuide.premium[1]} for Premium. Fiverr keeps 20% of each order.`, ur: `${sub.name.ur} ke naye sellers aam tor par Basic ke $${sub.priceGuide.basic[0]} se $${sub.priceGuide.basic[1]} aur Premium ke $${sub.priceGuide.premium[0]} se $${sub.priceGuide.premium[1]} lete hain. Fiverr har order ka 20% rakhta hai.` })
          : p({ en: "Choose a category in Overview to see typical prices.", ur: "Aam prices dekhne ke liye Overview mein category chunein." })}
      </p>
      {errs.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          {errs.map((e, i) => (
            <li key={i}>{p(e.text)}</li>
          ))}
        </ul>
      )}
      {/* Desktop: Fiverr-style table */}
      <div className="mt-6 hidden overflow-hidden rounded-xl border border-slate-200 md:block">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="w-[26%] p-3" />
              {PACKAGE_IDS.map((id) => (
                <th key={id} className="p-3 text-left font-bold uppercase tracking-wide text-slate-600">
                  {p(PACKAGE_LABEL[id])}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={cx(cell, "p-3 font-medium text-slate-600")}>{p({ en: "Name and details", ur: "Naam aur tafseel" })}</td>
              {PACKAGE_IDS.map((id) => (
                <td key={id} className={cell}>
                  {editor(id)}
                </td>
              ))}
            </tr>
            <tr>
              <td className={cx(cell, "p-3 font-medium text-slate-600")}>{p({ en: "Delivery time", ur: "Delivery ka waqt" })}</td>
              {PACKAGE_IDS.map((id) => (
                <td key={id} className={cell}>
                  {delivery(id)}
                </td>
              ))}
            </tr>
            <tr>
              <td className={cx(cell, "p-3 font-medium text-slate-600")}>{p({ en: "Revisions", ur: "Revisions" })}</td>
              {PACKAGE_IDS.map((id) => (
                <td key={id} className={cell}>
                  {revisions(id)}
                </td>
              ))}
            </tr>
            {features.map((f) => (
              <tr key={f}>
                <td className={cx(cell, "p-3 text-slate-700")}>{f}</td>
                {PACKAGE_IDS.map((id) => (
                  <td key={id} className={cell}>
                    {featureBox(id, f)}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="bg-slate-50">
              <td className={cx(cell, "p-3 font-bold")}>{p({ en: "Price (USD)", ur: "Price (USD)" })}</td>
              {PACKAGE_IDS.map((id) => (
                <td key={id} className={cell}>
                  {price(id)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {/* Phones: one package at a time */}
      <div className="mt-6 md:hidden">
        <div className="mb-4 grid grid-cols-3 rounded-lg bg-slate-100 p-1">
          {PACKAGE_IDS.map((id) => (
            <button key={id} type="button" onClick={() => setMob(id)} className={cx("rounded-md py-2 text-sm font-bold", mob === id ? "bg-white shadow-sm" : "text-slate-500")}>
              {p(PACKAGE_LABEL[id])}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {editor(mob)}
          {delivery(mob)}
          {revisions(mob)}
          <div className="rounded-lg border border-slate-200">
            {features.map((f) => (
              <label key={f} className="flex items-center justify-between border-b border-slate-100 px-3 py-2 text-sm last:border-0">
                {f}
                <input type="checkbox" className="h-4 w-4 accent-jade-600" checked={gig.packages[mob].features.includes(f)} onChange={(e) => upd(mob, { features: e.target.checked ? [...gig.packages[mob].features, f] : gig.packages[mob].features.filter((x) => x !== f) })} />
              </label>
            ))}
          </div>
          {price(mob)}
        </div>
      </div>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = custom.trim().slice(0, 50);
          if (f && !features.includes(f)) upd("premium", { features: [...gig.packages.premium.features, f] });
          setCustom("");
        }}
      >
        <input className={cx(inputCls(), "max-w-sm text-sm")} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={p({ en: "Add your own deliverable (e.g. 24-hour delivery)", ur: "Apni deliverable likhein (maslan 24 ghante delivery)" })} aria-label={p({ en: "Custom deliverable", ur: "Apni deliverable" })} />
        <Button type="submit" variant="secondary">
          <Plus className="h-4 w-4" aria-hidden /> {p({ en: "Add", ur: "Shamil" })}
        </Button>
      </form>
    </Card>
  );
}

function Extras({ gig, set, errs }: { gig: FlGig; set: (p: Partial<FlGig>) => void; errs: ReturnType<typeof stepErrors> }) {
  const { p } = useApp();
  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8" data-testid="gig-faqs">
        <h2 className="text-xl font-bold">{p({ en: "Frequently asked questions", ur: "Aksar pooche jane wale sawal" })}</h2>
        <p className="mt-1 text-sm text-slate-500">{p({ en: "Answer the questions buyers ask most, so they can order with confidence.", ur: "Buyers ke aam sawalon ke jawab dein taake woh itminan se order karein." })}</p>
        <div className="mt-5 space-y-4">
          {gig.faqs.map((f, i) => (
            <div key={f.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex gap-2">
                <input className={inputCls(errs.length > 0 && !f.q.trim())} placeholder={p({ en: "Question, e.g. What do you need from me?", ur: "Sawal, maslan Aap ko mujh se kya chahiye?" })} maxLength={LIMITS.faqQ} value={f.q} onChange={(e) => set({ faqs: gig.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} aria-label={p({ en: "Question", ur: "Sawal" })} data-testid={`faq-q-${i}`} />
                <button type="button" onClick={() => set({ faqs: gig.faqs.filter((_, j) => j !== i) })} className="rounded-lg px-2 text-slate-500 hover:bg-slate-100" aria-label={p({ en: "Remove FAQ", ur: "FAQ hatayein" })}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <textarea rows={3} className={cx(inputCls(errs.length > 0 && !f.a.trim()), "mt-2 resize-y")} placeholder={p({ en: "Answer", ur: "Jawab" })} maxLength={LIMITS.faqA} value={f.a} onChange={(e) => set({ faqs: gig.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} aria-label="Answer" data-testid={`faq-a-${i}`} />
            </div>
          ))}
          {gig.faqs.length < LIMITS.faqs && (
            <Button variant="secondary" onClick={() => set({ faqs: [...gig.faqs, { id: newId("f"), q: "", a: "" }] })} data-testid="add-faq">
              <Plus className="h-4 w-4" aria-hidden /> {p({ en: "Add FAQ", ur: "FAQ shamil karein" })}
            </Button>
          )}
        </div>
      </Card>
      <Card className="p-6 sm:p-8" data-testid="gig-requirements">
        <h2 className="text-xl font-bold">{p({ en: "Get all the information you need from buyers", ur: "Buyers se zaroori maloomat lein" })}</h2>
        <p className="mt-1 text-sm text-slate-500">{p({ en: "Buyers answer these when they order, so you can start straight away.", ur: "Buyers order karte waqt in ke jawab dete hain, taake aap foran kaam shuru karein." })}</p>
        {errs.some((e) => e.field === "requirements") && <p className="mt-3 text-sm font-medium text-red-600">{p(errs.find((e) => e.field === "requirements")!.text)}</p>}
        <div className="mt-5 space-y-3">
          {gig.requirements.map((r, i) => (
            <div key={r.id} className="flex items-start gap-2">
              <span className="mt-2.5 w-6 text-sm font-bold text-slate-400">{i + 1}.</span>
              <div className="flex-1">
                <textarea rows={2} className={cx(inputCls(), "resize-none")} placeholder={p({ en: "e.g. Please share your logo, brand colours and 2 accounts whose style you like.", ur: "maslan Apna logo, brand colours aur 2 pasandeeda accounts share karein." })} maxLength={LIMITS.reqQ} value={r.q} onChange={(e) => set({ requirements: gig.requirements.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} aria-label={p({ en: "Requirement", ur: "Zaroorat" })} data-testid={`req-${i}`} />
                <label className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" className="accent-jade-600" checked={r.required} onChange={(e) => set({ requirements: gig.requirements.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)) })} /> {p({ en: "Answer is required", ur: "Jawab zaroori hai" })}
                </label>
              </div>
              <button type="button" onClick={() => set({ requirements: gig.requirements.filter((_, j) => j !== i) })} className="mt-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label={p({ en: "Remove requirement", ur: "Zaroorat hatayein" })}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          {gig.requirements.length < LIMITS.requirements && (
            <Button variant="secondary" onClick={() => set({ requirements: [...gig.requirements, { id: newId("r"), q: "", required: true }] })} data-testid="add-req">
              <Plus className="h-4 w-4" aria-hidden /> {p({ en: "Add a question", ur: "Sawal shamil karein" })}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function Published({ id, xp }: { id: string; xp: number }) {
  const { p } = useApp();
  return (
    <Card className="mx-auto max-w-2xl p-8 text-center sm:p-12" data-testid="gig-published">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-jade-100 text-jade-700">
        <PartyPopper className="h-8 w-8" aria-hidden />
      </span>
      <h1 className="mt-5 text-3xl font-extrabold">{p({ en: "Your gig is live!", ur: "Aap ki gig live hai!" })}</h1>
      <p className="mx-auto mt-2 max-w-md text-slate-600">
        {p({ en: "It's published inside the Freelancing Lab and shows on your dashboard. In later Lab activities, simulated buyers will send enquiries about it.", ur: "Yeh Freelancing Lab ke andar publish hai aur dashboard par nazar aati hai. Aage ki Lab activities mein simulated buyers is ke baare mein poochenge." })}
      </p>
      {xp > 0 && <p className="mt-4 inline-flex rounded-full bg-amber-50 px-4 py-1.5 font-bold text-amber-800 ring-1 ring-amber-200">+{xp} XP</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton href={`/freelance/gigs/${id}`} size="lg" data-testid="view-live-gig">
          {p({ en: "View live gig", ur: "Live gig dekhein" })}
        </LinkButton>
        <LinkButton href="/freelance/jobs" variant="secondary" size="lg">
          {p({ en: "Find work on the job board", ur: "Job board par kaam dhoondein" })}
        </LinkButton>
      </div>
    </Card>
  );
}

export { getArt };
