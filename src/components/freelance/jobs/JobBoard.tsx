"use client";
// "Find work": a simulated Upwork-style job board with search, filters, tabs and saved jobs.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Heart, Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, JOBS, type ExperienceLevel, type FlJob } from "@content/freelance";
import { bestMatchRank, jobFit } from "@/lib/freelance/match";
import { Portal } from "../../ds/Portal";
import { useApp } from "../../AppProvider";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { JobCard } from "./JobCard";
import { Avatar, Button, Card, EmptyState, LinkButton, PageLoading, ScoreBar, cx, inputCls } from "../ui";

type Tab = "best" | "recent" | "saved";
type Filters = { cats: string[]; levels: ExperienceLevel[]; type: "" | "fixed" | "hourly"; budget: "" | "low" | "mid" | "high"; beginner: boolean; pakistan: "" | "pk" | "intl"; mySkills: boolean };
const EMPTY: Filters = { cats: [], levels: [], type: "", budget: "", beginner: false, pakistan: "", mySkills: false };

function budgetBand(j: FlJob): "low" | "mid" | "high" {
  if (j.type === "fixed") return j.budget[0] < 100 ? "low" : j.budget[0] <= 250 ? "mid" : "high";
  return j.budget[1] <= 10 ? "low" : j.budget[1] <= 20 ? "mid" : "high";
}

export function JobBoard() {
  const { p } = useApp();
  const { state } = useFreelance();
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) || "best");
  const [f, setF] = useState<Filters>(EMPTY);
  const [showFilters, setShowFilters] = useState(false);
  useSathiPage({ page: "jobs" });
  useEffect(() => {
    const x = params.get("q") ?? "";
    setQ(x);
    setQuery(x);
    if (params.get("tab")) setTab(params.get("tab") as Tab);
  }, [params]);

  const profile = state?.profile ?? null;
  const fits = useMemo(() => new Map(JOBS.map((j) => [j.slug, jobFit(j, profile).score])), [profile]);
  const list = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    let jobs = JOBS.filter((j) => {
      const hay = `${j.title} ${j.description.join(" ")} ${j.skills.join(" ")} ${j.client.company} ${j.client.country}`.toLowerCase();
      if (words.length && !words.every((w) => hay.includes(w))) return false;
      if (f.cats.length && !f.cats.includes(j.category)) return false;
      if (f.levels.length && !f.levels.includes(j.experience)) return false;
      if (f.type && j.type !== f.type) return false;
      if (f.budget && budgetBand(j) !== f.budget) return false;
      if (f.beginner && j.learnerLevel !== "beginner") return false;
      if (f.pakistan === "pk" && j.client.countryCode !== "PK") return false;
      if (f.pakistan === "intl" && j.client.countryCode === "PK") return false;
      if (f.mySkills && (fits.get(j.slug) ?? 0) < 40) return false;
      return true;
    });
    if (tab === "saved") {
      const order = state?.saved.map((s) => s.jobSlug) ?? [];
      jobs = jobs.filter((j) => order.includes(j.slug)).sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
    } else if (tab === "recent") jobs = [...jobs].sort((a, b) => a.postedHoursAgo - b.postedHoursAgo);
    else jobs = [...jobs].sort((a, b) => bestMatchRank(b, fits.get(b.slug) ?? 0) - bestMatchRank(a, fits.get(a.slug) ?? 0) || a.postedHoursAgo - b.postedHoursAgo);
    return jobs;
  }, [query, f, tab, state?.saved, fits]);

  if (!state) return <PageLoading />;
  const active = (Object.keys(f) as (keyof Filters)[]).filter((k) => (Array.isArray(f[k]) ? (f[k] as unknown[]).length : !!f[k])).length;
  const toggle = <K extends "cats" | "levels">(k: K, v: Filters[K][number]) => setF((x) => ({ ...x, [k]: (x[k] as string[]).includes(v as string) ? (x[k] as string[]).filter((y) => y !== v) : [...(x[k] as string[]), v] }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setQuery(q.trim());
    router.replace(`/freelance/jobs${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  const filters = (
    <div className="space-y-6 text-sm" data-testid="job-filters">
      <FilterGroup title={p({ en: "Category", ur: "Category" })}>
        {CATEGORIES.map((c) => (
          <Check key={c.id} checked={f.cats.includes(c.id)} onChange={() => toggle("cats", c.id)} label={p(c.name)} count={JOBS.filter((j) => j.category === c.id).length} testId={`f-cat-${c.id}`} />
        ))}
      </FilterGroup>
      <FilterGroup title={p({ en: "Experience level", ur: "Tajurbe ka level" })}>
        {(["entry", "intermediate", "expert"] as const).map((l) => (
          <Check key={l} checked={f.levels.includes(l)} onChange={() => toggle("levels", l)} label={p({ entry: { en: "Entry level", ur: "Entry level" }, intermediate: { en: "Intermediate", ur: "Intermediate" }, expert: { en: "Expert", ur: "Expert" } }[l])} count={JOBS.filter((j) => j.experience === l).length} testId={`f-level-${l}`} />
        ))}
      </FilterGroup>
      <FilterGroup title={p({ en: "Job type", ur: "Job ki qisam" })}>
        <Radio name="type" checked={f.type === ""} onChange={() => setF({ ...f, type: "" })} label={p({ en: "Any", ur: "Koi bhi" })} />
        <Radio name="type" checked={f.type === "hourly"} onChange={() => setF({ ...f, type: "hourly" })} label={p({ en: "Hourly", ur: "Hourly" })} testId="f-type-hourly" />
        <Radio name="type" checked={f.type === "fixed"} onChange={() => setF({ ...f, type: "fixed" })} label={p({ en: "Fixed-price", ur: "Fixed price" })} testId="f-type-fixed" />
      </FilterGroup>
      <FilterGroup title={p({ en: "Budget", ur: "Budget" })}>
        <Radio name="budget" checked={f.budget === ""} onChange={() => setF({ ...f, budget: "" })} label={p({ en: "Any budget", ur: "Koi bhi budget" })} />
        <Radio name="budget" checked={f.budget === "low"} onChange={() => setF({ ...f, budget: "low" })} label={p({ en: "Under $100 · up to $10/hr", ur: "$100 se kam · $10/hr tak" })} testId="f-budget-low" />
        <Radio name="budget" checked={f.budget === "mid"} onChange={() => setF({ ...f, budget: "mid" })} label={p({ en: "$100 to $250 · $10 to $20/hr", ur: "$100 se $250 · $10 se $20/hr" })} />
        <Radio name="budget" checked={f.budget === "high"} onChange={() => setF({ ...f, budget: "high" })} label={p({ en: "Over $250 · $20+/hr", ur: "$250 se zyada · $20+/hr" })} />
      </FilterGroup>
      <FilterGroup title={p({ en: "Client location", ur: "Client ki location" })}>
        <Radio name="loc" checked={f.pakistan === ""} onChange={() => setF({ ...f, pakistan: "" })} label={p({ en: "Anywhere", ur: "Kahin bhi" })} />
        <Radio name="loc" checked={f.pakistan === "pk"} onChange={() => setF({ ...f, pakistan: "pk" })} label="Pakistan" />
        <Radio name="loc" checked={f.pakistan === "intl"} onChange={() => setF({ ...f, pakistan: "intl" })} label={p({ en: "International", ur: "Bairoon-e-mulk" })} />
      </FilterGroup>
      <FilterGroup title={p({ en: "For you", ur: "Aap ke liye" })}>
        <Check checked={f.beginner} onChange={() => setF({ ...f, beginner: !f.beginner })} label={p({ en: "Beginner friendly", ur: "Beginners ke liye" })} testId="f-beginner" />
        <Check checked={f.mySkills} onChange={() => setF({ ...f, mySkills: !f.mySkills })} label={p({ en: "Matches my skills", ur: "Meri skills se milti" })} />
      </FilterGroup>
      {active > 0 && (
        <button type="button" onClick={() => setF(EMPTY)} className="font-semibold text-jade-700 hover:underline">
          {p({ en: "Clear all filters", ur: "Saare filters hatayein" })}
        </button>
      )}
    </div>
  );

  return (
    <>
    <div className="mb-5 flex items-center gap-3">
      <span className="logo-orb" style={{ ["--z" as string]: "44px" }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/upwork.png" alt="Upwork logo" /></span>
      <div>
        <p className="eyebrow">{p({ en: "Upwork-style job board", ur: "Upwork jaisa job board" })}</p>
        <p className="font-display text-2xl font-bold">{p({ en: "Find work", ur: "Kaam dhoondein" })}</p>
      </div>
    </div>
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_300px]">
      <aside className="hidden lg:block">
        <h2 className="mb-4 text-lg font-bold">{p({ en: "Filter by", ur: "Filter" })}</h2>
        {filters}
      </aside>

      <div className="min-w-0">
        <form onSubmit={submit} className="flex gap-2" role="search">
          <label className="relative flex-1">
            <span className="sr-only">{p({ en: "Search for jobs", ur: "Jobs search karein" })}</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={p({ en: "Search for jobs, e.g. Canva, Excel, Instagram", ur: "Jobs search karein, maslan Canva, Excel, Instagram" })} className={cx(inputCls(), "h-12 rounded-full pl-11")} data-testid="job-search" />
          </label>
          <Button type="submit" size="lg" className="rounded-full px-6" data-testid="job-search-btn">
            {p({ en: "Search", ur: "Search" })}
          </Button>
          <Button variant="secondary" size="lg" className="rounded-full lg:hidden" onClick={() => setShowFilters(true)} aria-label={p({ en: "Filters", ur: "Filters" })}>
            <SlidersHorizontal className="h-5 w-5" aria-hidden /> {active > 0 && <span className="text-xs">{active}</span>}
          </Button>
        </form>

        <Card className="mt-5 overflow-hidden">
          <div className="flex items-end justify-between gap-3 border-b border-slate-200 px-5 pt-4 sm:px-7">
            <div role="tablist" className="flex gap-6">
              {(
                [
                  ["best", { en: "Best matches", ur: "Behtareen matches" }],
                  ["recent", { en: "Most recent", ur: "Taaza tareen" }],
                  ["saved", { en: `Saved jobs (${state.saved.length})`, ur: `Saved jobs (${state.saved.length})` }],
                ] as const
              ).map(([id, label]) => (
                <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)} className={cx("-mb-px border-b-2 pb-3 text-[15px] font-semibold transition", tab === id ? "border-jade-600 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")} data-testid={`tab-${id}`}>
                  {p(label)}
                </button>
              ))}
            </div>
            <p className="hidden pb-3 text-sm text-slate-500 sm:block" data-testid="job-count">
              {list.length} {p({ en: list.length === 1 ? "job" : "jobs", ur: "jobs" })}
            </p>
          </div>
          {tab === "best" && !profile && (
            <p className="border-b border-slate-200 bg-iris-50/50 px-5 py-3 text-sm text-slate-700 sm:px-7">
              {p({ en: "Create your profile to see which jobs match your skills.", ur: "Profile banayein taake pata chale kaunsi jobs aap ki skills se milti hain." })}{" "}
              <Link href="/freelance/profile" className="font-semibold text-jade-700 underline">
                {p({ en: "Create profile", ur: "Profile banayein" })}
              </Link>
            </p>
          )}
          {list.length ? (
            <div data-testid="job-list">
              {list.map((j) => (
                <JobCard key={j.slug} job={j} fit={fits.get(j.slug)} />
              ))}
            </div>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={tab === "saved" ? <Heart className="h-6 w-6" aria-hidden /> : <Search className="h-6 w-6" aria-hidden />}
                title={tab === "saved" ? p({ en: "No saved jobs yet", ur: "Abhi koi saved job nahi" }) : p({ en: "No jobs match your search", ur: "Aap ki search se koi job nahi mili" })}
                body={tab === "saved" ? p({ en: "Tap the heart on any job to keep it here while you prepare your proposal.", ur: "Kisi bhi job par heart dabayein taake proposal tayyar karte waqt woh yahan rahe." }) : p({ en: "Try fewer words or clear some filters.", ur: "Kam alfaaz likhein ya kuch filters hatayein." })}
                action={
                  tab === "saved" ? (
                    <Button variant="secondary" onClick={() => setTab("best")}>
                      {p({ en: "Browse jobs", ur: "Jobs dekhein" })}
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setF(EMPTY);
                        setQ("");
                        setQuery("");
                      }}
                    >
                      {p({ en: "Clear search", ur: "Search saaf karein" })}
                    </Button>
                  )
                }
              />
            </div>
          )}
        </Card>
      </div>

      <aside className="hidden space-y-5 xl:block">
        <ProfileSide />
      </aside>

      {showFilters && (
        <Portal>
        <div className="fixed inset-0 z-[72] flex bg-slate-900/40 lg:hidden" role="dialog" aria-modal="true" aria-label={p({ en: "Filters", ur: "Filters" })}>
          <div className="ml-auto flex h-full w-[86%] max-w-sm flex-col bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 p-4">
              <h2 className="text-lg font-bold">{p({ en: "Filters", ur: "Filters" })}</h2>
              <button type="button" onClick={() => setShowFilters(false)} className="rounded-full p-2 hover:bg-slate-100" aria-label="Close">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filters}</div>
            <div className="border-t border-slate-200 p-4">
              <Button className="w-full" onClick={() => setShowFilters(false)}>
                {p({ en: `Show ${list.length} jobs`, ur: `${list.length} jobs dikhayein` })}
              </Button>
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>
    </>
  );
}

function ProfileSide() {
  const { p } = useApp();
  const { state } = useFreelance();
  const prof = state?.profile;
  if (!prof)
    return (
      <Card className="p-5">
        <p className="font-bold">{p({ en: "Start with your profile", ur: "Profile se shuru karein" })}</p>
        <p className="mt-1 text-sm text-slate-500">{p({ en: "Clients check it before replying to proposals.", ur: "Clients proposals ka jawab dene se pehle ise dekhte hain." })}</p>
        <LinkButton href="/freelance/profile" className="mt-4 w-full">
          {p({ en: "Create profile", ur: "Profile banayein" })}
        </LinkButton>
      </Card>
    );
  const live = state.proposals.filter((x) => x.status === "submitted").length;
  return (
    <>
      <Card className="p-5">
        <div className="flex items-center gap-3">
          <Avatar choice={prof.avatar} name={prof.displayName} size={52} online />
          <div className="min-w-0">
            <Link href="/freelance/profile" className="block truncate font-bold hover:text-jade-700 hover:underline">
              {prof.displayName}
            </Link>
            <p className="truncate text-sm text-slate-500">{prof.title}</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
            <span>{p({ en: "Profile completeness", ur: "Profile kitni mukammal" })}</span>
            <span>{state.completeness || "-"}%</span>
          </div>
          <ScoreBar value={state.completeness} />
        </div>
      </Card>
      <Card className="divide-y divide-slate-100">
        <Link href="/freelance/proposals" className="flex items-center justify-between px-5 py-3 text-sm hover:bg-slate-50">
          <span className="font-medium">{p({ en: "Active proposals", ur: "Active proposals" })}</span>
          <span className="font-bold">{live}</span>
        </Link>
        <Link href="/freelance/jobs?tab=saved" className="flex items-center justify-between px-5 py-3 text-sm hover:bg-slate-50">
          <span className="font-medium">{p({ en: "Saved jobs", ur: "Saved jobs" })}</span>
          <span className="font-bold">{state.saved.length}</span>
        </Link>
        <Link href="/freelance/gigs" className="flex items-center justify-between px-5 py-3 text-sm hover:bg-slate-50">
          <span className="font-medium">{p({ en: "Published gigs", ur: "Published gigs" })}</span>
          <span className="font-bold">{state.gigs.filter((g) => g.status === "published").length}</span>
        </Link>
      </Card>
      <Card className="bg-gradient-to-br from-jade-700 to-jade-900 p-5 text-white">
        <p className="text-xs font-bold uppercase tracking-wide text-jade-200">{p({ en: "Tip", ur: "Tip" })}</p>
        <p className="mt-2 text-sm leading-relaxed">
          {p({
            en: "Jobs with fewer than 15 proposals and a client who has hired before give new freelancers the best odds.",
            ur: "Jin jobs par 15 se kam proposals hon aur client pehle hire kar chuka ho, wahan naye freelancers ke chances behtar hote hain.",
          })}
        </p>
      </Card>
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold text-slate-900">{title}</legend>
      <div className="space-y-2">{children}</div>
    </fieldset>
  );
}
function Check({ checked, onChange, label, count, testId }: { checked: boolean; onChange: () => void; label: string; count?: number; testId?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-slate-700">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 rounded border-slate-300 accent-jade-600" data-testid={testId} />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-xs text-slate-400">{count}</span>}
    </label>
  );
}
function Radio({ name, checked, onChange, label, testId }: { name: string; checked: boolean; onChange: () => void; label: string; testId?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-slate-700">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="h-4 w-4 accent-jade-600" data-testid={testId} />
      {label}
    </label>
  );
}
