"use client";
// Facebook Ads Manager simulation: business brief -> campaign -> ad set -> ad -> review ->
// launch (simulated) -> results and analysis -> edit and run again. Mentor on every step.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, BarChart3, ChevronRight, FlaskConical, Layers, Megaphone, Rocket, Sparkles, Store, Image as ImageIcon } from "lucide-react";
import { CHALLENGES, getBusiness, getChallenge, type FbCampaignConfig, type LabBusiness } from "@content/lab";
import { pkDate } from "@/lib/dates";
import { emptyConfig, validateConfig } from "@/lib/lab/fbConfig";
import type { MentorStep } from "@/lib/lab/api";
import { prepareRun } from "@/lib/lab/runLab";
import type { Analysis } from "@/lib/lab/analyse";
import type { GoalCheck, SimResult } from "@/lib/lab/simulate";
import * as labService from "@/services/labService";
import { useApp } from "../../AppProvider";
import { MentorPanel, type MentorMsg } from "../MentorPanel";
import { AdSetStep, AdStep, BusinessStep, CampaignStep, ReviewStep } from "./Steps";
import { Results } from "./Results";

type Step = MentorStep;
type Outcome = { result: SimResult; analysis: Analysis; goals: GoalCheck[]; goalMet: boolean; xpAwarded: number | null; savedAt?: string };

const ORDER: Step[] = ["business", "campaign", "adset", "ad", "review"];

export function AdsManager({ courseSlug }: { courseSlug: string }) {
  const { p, lang, refresh } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const challenge = getChallenge(params.get("challenge") ?? "") ?? getChallenge("fb-free-practice")!;
  const runId = params.get("run");
  const hub = `/learn/${courseSlug}/lab`;
  const goalList = CHALLENGES.filter((c) => c.platform === challenge.platform && c.goals.length > 0);
  const nextChallenge = goalList[goalList.findIndex((c) => c.slug === challenge.slug) + 1];

  const [business, setBusiness] = useState<LabBusiness | null>(challenge.businessSlug ? getBusiness(challenge.businessSlug) ?? null : null);
  const [config, setConfig] = useState<FbCampaignConfig | null>(business ? emptyConfig(business, pkDate()) : null);
  const [step, setStep] = useState<Step>("business");
  const [launching, setLaunching] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [previous, setPrevious] = useState<SimResult | null>(null);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [messages, setMessages] = useState<MentorMsg[]>([]);
  const [mentorBusy, setMentorBusy] = useState(false);
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);
  const [draft, setDraft] = useState("");
  const top = useRef<HTMLDivElement>(null);

  // Open a saved run: recompute its results locally (same engine, nothing is saved again).
  useEffect(() => {
    if (!runId) return;
    let alive = true;
    labService.getRunConfig(runId).then((saved) => {
      if (!alive || !saved) return;
      const b = getBusiness(saved.config.businessSlug);
      if (!b) return;
      const prep = prepareRun(saved.challengeSlug, b.slug, saved.config, pkDate());
      setBusiness(b);
      setConfig(saved.config);
      if (prep.ok) {
        setOutcome({ result: prep.result, analysis: prep.analysis, goals: prep.goals, goalMet: prep.goalMet, xpAwarded: null });
        setStep("results");
      } else setStep("review");
    });
    return () => {
      alive = false;
    };
  }, [runId]);

  useEffect(() => {
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  const issues = useMemo(() => (config && business ? validateConfig(config, business, challenge) : []), [config, business, challenge]);
  const errorsAt = (lvl: "campaign" | "adset" | "ad") => issues.filter((i) => i.level === lvl && i.severity === "error").length;

  const update = useCallback((fn: (c: FbCampaignConfig) => void) => {
    setConfig((c) => {
      if (!c) return c;
      const next = structuredClone(c);
      fn(next);
      return next;
    });
  }, []);

  const pick = (slug: string) => {
    const b = getBusiness(slug);
    if (!b) return;
    setBusiness(b);
    setConfig(emptyConfig(b, pkDate()));
    setOutcome(null);
    setPrevious(null);
  };

  const launch = async () => {
    if (!config || !business) return;
    setLaunching(true);
    setLaunchError(null);
    const r = await labService.launchRun({ requestId: labService.newRequestId(), challengeSlug: challenge.slug, businessSlug: business.slug, config });
    setLaunching(false);
    if (!r.ok) {
      setLaunchError(p(r.message));
      return;
    }
    if (outcome) setPrevious(outcome.result);
    setOutcome({ result: r.result, analysis: r.analysis, goals: r.goals, goalMet: r.goalMet, xpAwarded: r.xpAwarded });
    setStep("results");
    refresh();
  };

  const ask = async (q: string) => {
    if (!config || !business) return;
    setMentorOpen(true);
    setDraft("");
    const history = messages.filter((m) => m.role !== "error").slice(-6).map((m) => ({ role: m.role as "you" | "mentor", text: m.text }));
    setMessages((m) => [...m, { role: "you", text: q }]);
    setMentorBusy(true);
    const r = await labService.askMentor({
      requestId: labService.newRequestId(),
      question: q,
      lang,
      step,
      challengeSlug: challenge.slug,
      businessSlug: business.slug,
      config,
      launched: step === "results",
      history,
    });
    setMentorBusy(false);
    if (r.ok) {
      setMessages((m) => [...m, { role: "mentor", text: r.reply }]);
      setUsage(r.usage);
    } else {
      setMessages((m) => [...m, { role: "error", text: p(r.message) }]);
      if (r.usage) setUsage(r.usage);
    }
  };

  const idx = ORDER.indexOf(step);
  const nav: { id: Step; label: string; icon: typeof Store; errors?: number; disabled?: boolean }[] = [
    { id: "business", label: p({ en: "Business brief", ur: "Business brief" }), icon: Store },
    { id: "campaign", label: p({ en: "Campaign", ur: "Campaign" }), icon: Megaphone, errors: errorsAt("campaign"), disabled: !business },
    { id: "adset", label: p({ en: "Ad set", ur: "Ad set" }), icon: Layers, errors: errorsAt("adset"), disabled: !business },
    { id: "ad", label: p({ en: "Ad", ur: "Ad" }), icon: ImageIcon, errors: errorsAt("ad"), disabled: !business },
    { id: "review", label: p({ en: "Review and launch", ur: "Review aur launch" }), icon: Rocket, disabled: !business },
    ...(outcome ? [{ id: "results" as Step, label: p({ en: "Results", ur: "Nataij" }), icon: BarChart3 }] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl" ref={top}>
      <div className="mb-3 flex flex-wrap items-center gap-1 text-sm text-muted">
        <Link href={hub} className="font-bold hover:text-ink">
          {p({ en: "Marketing Lab", ur: "Marketing Lab" })}
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden />
        <span>{p(challenge.title)}</span>
      </div>

      <div className="overflow-hidden rounded-2xl border-2 border-line bg-[#f0f2f5]">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1b74e4] text-white">
              <Megaphone className="h-5 w-5" aria-hidden />
            </span>
            <div className="leading-tight">
              <h1 className="font-extrabold text-slate-900">{p({ en: "Ads Manager (simulation)", ur: "Ads Manager (simulation)" })}</h1>
              <p className="text-xs text-slate-500">{business ? `${business.icon} ${business.name}` : p({ en: "Choose a business", ur: "Business chunein" })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-800 sm:inline-flex">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Practice mode: nothing is published", ur: "Practice mode: kuch publish nahi hota" })}
            </span>
            <button type="button" onClick={() => setMentorOpen(true)} disabled={!business} className="inline-flex items-center gap-1.5 rounded-lg bg-iris-600 px-3 py-2 text-sm font-bold text-white hover:bg-iris-500 disabled:opacity-50" data-testid="open-mentor">
              <Sparkles className="h-4 w-4" aria-hidden /> {p({ en: "Mentor", ur: "Mentor" })}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[210px_minmax(0,1fr)]">
          <nav aria-label={p({ en: "Campaign steps", ur: "Campaign ke steps" })} className="min-w-0 border-b border-slate-200 bg-white lg:border-b-0 lg:border-r">
            <ol className="flex gap-1 overflow-x-auto p-2 lg:flex-col">
              {nav.map((n) => {
                const Icon = n.icon;
                const on = step === n.id;
                return (
                  <li key={n.id} className="shrink-0">
                    <button
                      type="button"
                      disabled={n.disabled}
                      onClick={() => setStep(n.id)}
                      aria-current={on ? "step" : undefined}
                      data-testid={`nav-${n.id}`}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition disabled:opacity-40 ${on ? "bg-[#e7f0fd] text-[#0b5cd5]" : "text-slate-700 hover:bg-slate-100"}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="whitespace-nowrap">{n.label}</span>
                      {!!n.errors && (
                        <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-100 px-1 text-[11px] font-bold text-red-700" aria-label={`${n.errors} errors`}>
                          {n.errors}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <section className="min-w-0 p-3 sm:p-5">
            {step === "business" && <BusinessStep business={business} challenge={challenge} onPick={pick} canPick={!challenge.businessSlug} />}
            {config && business && step === "campaign" && <CampaignStep config={config} update={update} business={business} challenge={challenge} issues={issues} />}
            {config && business && step === "adset" && <AdSetStep config={config} update={update} business={business} challenge={challenge} issues={issues} />}
            {config && business && step === "ad" && <AdStep config={config} update={update} business={business} challenge={challenge} issues={issues} onAskMentor={ask} />}
            {config && business && step === "review" && (
              <ReviewStep
                config={config}
                update={update}
                business={business}
                challenge={challenge}
                issues={issues}
                onEdit={(s) => setStep(s)}
                onLaunch={launch}
                launching={launching}
              />
            )}
            {config && business && step === "results" && outcome && (
              <Results
                config={config}
                business={business}
                challenge={challenge}
                {...outcome}
                previous={previous}
                onEdit={() => setStep("campaign")}
                onAsk={ask}
                onHub={() => router.push(hub)}
                nextHref={nextChallenge && challenge.goals.length ? `${hub}/${nextChallenge.platform}?challenge=${nextChallenge.slug}` : hub}
              />
            )}

            {launchError && (
              <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {launchError}
              </p>
            )}

            {step !== "results" && (
              <div className="mt-5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 disabled:opacity-40"
                  disabled={idx <= 0}
                  onClick={() => setStep(ORDER[idx - 1])}
                  data-testid="back-btn"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden /> {p({ en: "Back", ur: "Wapas" })}
                </button>
                {idx < ORDER.length - 1 && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1b74e4] px-4 py-2 text-sm font-bold text-white hover:bg-[#1565c9] disabled:opacity-40"
                    disabled={!business}
                    onClick={() => setStep(ORDER[idx + 1])}
                    data-testid="next-btn"
                  >
                    {p({ en: "Next", ur: "Aage" })} <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-muted">
        {p({
          en: "SkillSathi's Ads Manager is a learning simulation. It is not made by or connected to Meta, and all businesses and results are fictional.",
          ur: "SkillSathi ka Ads Manager seekhne ki simulation hai. Yeh Meta ka bana hua ya us se juda hua nahi, aur tamam businesses aur nataij farzi hain.",
        })}
      </p>

      <MentorPanel open={mentorOpen} onClose={() => setMentorOpen(false)} step={step} messages={messages} busy={mentorBusy} usage={usage} draft={draft} setDraft={setDraft} onSend={ask} />
    </div>
  );
}
