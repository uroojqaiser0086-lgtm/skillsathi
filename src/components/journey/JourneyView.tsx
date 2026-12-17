"use client";
// Journey map page (redesign): a course switcher, the 3D miniature city (lazy, with an automatic
// 2D list fallback), Focus / Show whole path, a World picker (front-end only, saved in this browser,
// unlocked by the learner's real XP; locked worlds can be previewed) and the list of real steps.
// When saved progress has moved on since the last visit, the city plays the completion animation.
import { FloatingDecor } from "../ds/FloatingDecor";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Bi, PublicCourse } from "@/lib/types";
import { loadLearnDone } from "@/services/learnService";
import { loadAllBest } from "@/services/portfolioService";
import type { Best } from "@/lib/portfolio/report";
import { useApp } from "../AppProvider";
import { Ic } from "../ds/Icon";
import { CourseTile, LevelPill, PlatformBadges } from "../ds/bits";
import { COURSE_ORDER, courseIdOf, type CourseId } from "../ds/course";
import { startRouteBar, useReducedMotion } from "../ds/motion";
import { Celebrate } from "../ds/Celebrate";
import { SathiMascot } from "../sathi/SathiMascot";
import { buildSteps, type Step } from "./steps";
import type { CityHandle } from "./JourneyCity3D";
import type { JourneyView3D } from "../three/engine";

/** sessionStorage key for "Back to journey" (read by BackToJourney too). */
export const RETURN_KEY = "ss_journey_return";

const JourneyCity3D = dynamic(() => import("./JourneyCity3D").then((m) => m.JourneyCity3D), { ssr: false, loading: () => <div className="ss-jcanvas animate-pulse" aria-busy="true" /> });

const WORLDS: { id: string; name: Bi; xp: number }[] = [
  { id: "lahore", name: { en: "Lahore", ur: "Lahore" }, xp: 0 },
  { id: "island", name: { en: "Tropical island", ur: "Tropical island" }, xp: 0 },
  { id: "paris", name: { en: "Paris", ur: "Paris" }, xp: 1000 },
  { id: "tokyo", name: { en: "Tokyo", ur: "Tokyo" }, xp: 1500 },
  { id: "newyork", name: { en: "New York", ur: "New York" }, xp: 2000 },
  { id: "enchanted", name: { en: "Enchanted Academy", ur: "Enchanted Academy" }, xp: 2500 },
];
const LV: Record<"beg" | "int" | "adv", Bi> = { beg: { en: "Beginner", ur: "Beginner" }, int: { en: "Intermediate", ur: "Intermediate" }, adv: { en: "Advanced", ur: "Advanced" } };
const KIND: Record<Step["kind"], Bi> = { lesson: { en: "Lesson", ur: "Lesson" }, practice: { en: "Practice", ur: "Practice" }, sim: { en: "Simulation", ur: "Simulation" }, project: { en: "Final project", ur: "Final project" } };
const KIND_ICON = { lesson: "book", practice: "dumbbell", sim: "flask", project: "flag" } as const;

function can3D() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function JourneyView({ courses }: { courses: PublicCourse[] }) {
  const { p, stats } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const reduced = useReducedMotion();
  const ordered = [...courses].sort((a, b) => COURSE_ORDER.indexOf(courseIdOf(a.slug) ?? "excel") - COURSE_ORDER.indexOf(courseIdOf(b.slug) ?? "excel"));
  const slug = ordered.find((c) => c.slug === params.get("course"))?.slug ?? ordered[0]?.slug ?? "";
  const course = ordered.find((c) => c.slug === slug);
  const cid: CourseId = courseIdOf(slug) ?? "excel";

  const [learnDone, setLearnDone] = useState<Set<string> | null>(null);
  const [best, setBest] = useState<Record<string, Best> | null>(null);
  const [view, setView] = useState<"3d" | "2d">("3d");
  const [world, setWorld] = useState("lahore");
  const [preview, setPreview] = useState<string | null>(null);
  const [worldsOpen, setWorldsOpen] = useState(false);
  const [selected, setSelected] = useState(-1);
  const [celebrate, setCelebrate] = useState<Bi | null>(null);
  const city = useRef<CityHandle>(null);
  const [opening, setOpening] = useState(-1);
  const [listOpen, setListOpen] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem("ss_jlist") === "0") setListOpen(false);
    } catch {}
  }, []);
  const toggleList = (v: boolean) => {
    setListOpen(v);
    try {
      localStorage.setItem("ss_jlist", v ? "1" : "0");
    } catch {}
  };
  // coming back from a lesson opened here: same course, step and camera view
  const restore = useRef<{ slug: string; sel: number; view: JourneyView3D | null } | null>(null);
  if (restore.current === null && typeof window !== "undefined") {
    try {
      restore.current = JSON.parse(sessionStorage.getItem(RETURN_KEY) ?? "null") ?? { slug: "", sel: -1, view: null };
    } catch {
      restore.current = { slug: "", sel: -1, view: null };
    }
  }

  useEffect(() => {
    loadLearnDone().then(setLearnDone).catch(() => setLearnDone(new Set()));
    loadAllBest().then(setBest).catch(() => setBest({}));
    try {
      const w = localStorage.getItem("ss_world");
      if (w && WORLDS.some((x) => x.id === w)) setWorld(w);
    } catch {}
    if (!can3D()) setView("2d");
  }, []);

  const steps = useMemo(() => (learnDone && best ? buildSteps(slug, learnDone, best, p) : null), [slug, learnDone, best, p]);
  const nextIdx = steps?.findIndex((s) => s.st === "n") ?? -1;
  const back = restore.current && restore.current.slug === slug && steps && restore.current.sel < steps.length ? restore.current : null;
  useEffect(() => setSelected(back ? back.sel : nextIdx), [nextIdx, slug, back]);
  // prefetch the selected step so opening it is quick
  useEffect(() => {
    if (steps?.[selected]) router.prefetch(steps[selected].href);
  }, [selected, steps, router]);

  // completion animation: compare with what this browser saw last time on this course
  const [initItems, setInitItems] = useState<Step[] | null>(null);
  const pendingUpdate = useRef<{ done: number; next: number } | null>(null);
  useEffect(() => {
    if (!steps) return setInitItems(null);
    const key = `ss_journey_${slug}`;
    let prev: string[] | null = null;
    try {
      prev = JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {}
    try {
      localStorage.setItem(key, JSON.stringify(steps.map((s) => s.st)));
    } catch {}
    const changed = prev && prev.length === steps.length && prev.some((st, i) => st !== "d" && steps[i].st === "d");
    if (changed && prev) {
      const doneI = steps.findIndex((s, i) => s.st === "d" && prev![i] !== "d");
      pendingUpdate.current = { done: doneI, next: steps.findIndex((s) => s.st === "n") };
      setInitItems(steps.map((s, i) => ({ ...s, st: (prev![i] as Step["st"]) ?? s.st })));
      // a level finished since last time → level celebration
      for (const l of ["beg", "int", "adv"] as const) {
        const idx = steps.map((s, i) => [s, i] as const).filter(([s]) => s.lvl === l).map(([, i]) => i);
        if (idx.every((i) => steps[i].st === "d") && !idx.every((i) => prev![i] === "d")) setCelebrate(LV[l]);
      }
    } else {
      pendingUpdate.current = null;
      setInitItems(steps);
    }
  }, [steps, slug]);

  const onCityReady = () => {
    const u = pendingUpdate.current;
    if (!u || !steps) return;
    pendingUpdate.current = null;
    setTimeout(() => city.current?.update(steps, Math.max(0, u.done), u.next), reduced ? 100 : 2400);
  };

  const xp = stats?.totalXp ?? 0;
  const shown = preview ?? world;
  const pickWorld = (id: string) => {
    const w = WORLDS.find((x) => x.id === id)!;
    city.current?.setWorld(id);
    if (xp >= w.xp) {
      setWorld(id);
      setPreview(null);
      try {
        localStorage.setItem("ss_world", id);
      } catch {}
    } else setPreview(id);
    setWorldsOpen(false);
  };
  const previewW = preview ? WORLDS.find((x) => x.id === preview) : null;

  /** Select a step: the camera flies there; Sathi stays at the real checkpoint. Nothing opens. */
  const choose = (i: number) => {
    if (i === selected) return open(i);
    setSelected(i);
    if (view === "3d") city.current?.select(i);
  };
  /** Open a step: instant feedback, remember where we were for "Back to journey". */
  const open = (i: number) => {
    const st = steps?.[i];
    if (!st || opening >= 0) return;
    setSelected(i);
    setOpening(i);
    try {
      sessionStorage.setItem(RETURN_KEY, JSON.stringify({ slug, sel: i, view: city.current?.getView() ?? null, href: st.href.split("?")[0], back: `/journey?course=${slug}` }));
    } catch {}
    startRouteBar();
    router.push(st.href);
  };

  const done = steps?.filter((s) => s.st === "d").length ?? 0;
  const legend = (
    <>
      <span><i style={{ background: "var(--cc)" }} /> {p({ en: "Done", ur: "Mukammal" })}</span>
      <span><i style={{ background: "#E8AE2E" }} /> {p({ en: "Next step", ur: "Agla qadam" })}</span>
      <span><i style={{ background: "#fff", border: "1px solid #c9b894" }} /> {p({ en: "Open", ur: "Khula" })}</span>
    </>
  );

  return (
    <div className="ss-journey mx-auto max-w-[1300px]" data-course={cid}>
      <header className="relative isolate mb-4 flex flex-wrap items-end justify-between gap-4 lg:mb-3 lg:flex-nowrap lg:items-center">
        <FloatingDecor variant="course" course={cid} count={5} tone="text-[var(--cc)]" />
        <div>
          <p className="eyebrow flex items-center gap-2 lg:hidden"><Ic name="journey" className="h-4 w-4 text-[var(--cc)]" /> {p({ en: "Learning journey", ur: "Seekhne ka safar" })}</p>
          <h1 className="mt-1 text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold leading-tight lg:mt-0 lg:truncate lg:text-[1.7rem]">{course ? p(course.name) : ""}</h1>
          <p className="mt-1 text-muted lg:mt-0 lg:text-sm">{steps ? p({ en: `${done} of ${steps.length} checkpoints done`, ur: `${steps.length} mein se ${done} checkpoints mukammal` }) : "…"}</p>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          {/* compact "Next step" card up here, so the step list beside the map has room */}
          <div className="card flex min-w-0 max-w-full items-center gap-2 !rounded-[16px] py-1 pl-1 pr-2.5 max-sm:w-full" data-testid="journey-next">
            <span className="h-[64px] w-[64px] shrink-0"><SathiMascot course={cid} size={64} greet /></span>
            <div className="min-w-0 max-w-[230px] flex-1">
              <p className="eyebrow !text-[10px]">{p({ en: "Next step", ur: "Agla qadam" })}</p>
              <p className="truncate text-sm font-bold" title={steps && nextIdx >= 0 ? steps[nextIdx].title : undefined}>{steps && nextIdx >= 0 ? steps[nextIdx].title : p({ en: "All checkpoints done!", ur: "Saare checkpoints mukammal!" })}</p>
            </div>
            {steps && nextIdx >= 0 && <Link href={steps[nextIdx].href} className="btn btn-primary btn-sm shrink-0 !bg-[var(--cc)]">{p({ en: "Continue", ur: "Jaari rakhein" })} <Ic name="arrow" className="h-4 w-4" /></Link>}
          </div>
          <div className="ss-seg" role="group" aria-label={p({ en: "View", ur: "View" })}>
            <button type="button" aria-pressed={view === "3d"} onClick={() => can3D() && setView("3d")}>3D</button>
            <button type="button" aria-pressed={view === "2d"} onClick={() => setView("2d")}>{p({ en: "List", ur: "List" })}</button>
          </div>
          <div className="relative">
            <button type="button" className="btn btn-ghost btn-sm" aria-expanded={worldsOpen} onClick={() => setWorldsOpen((v) => !v)} data-testid="journey-world">
              <Ic name="globe" className="h-4 w-4" /> {p({ en: "World", ur: "Duniya" })}: {p(WORLDS.find((w) => w.id === shown)!.name)}
            </button>
            {worldsOpen && (
              <div className="ss-dropdown right-0 !min-w-[260px]" role="menu">
                {WORLDS.map((w) => {
                  const ok = xp >= w.xp;
                  return (
                    <button key={w.id} type="button" role="menuitem" onClick={() => pickWorld(w.id)} className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left text-sm font-semibold hover:bg-sand">
                      <span>{p(w.name)}</span>
                      {ok ? (shown === w.id ? <Ic name="check" className="h-4 w-4 text-jade-600" /> : null) : <span className="ss-tag bg-sand text-muted"><Ic name="lock" className="h-3 w-3" /> {w.xp} XP</span>}
                    </button>
                  );
                })}
                <p className="px-3 pb-2 pt-1 text-xs text-muted">{p({ en: "Worlds change the city style only. Your road and checkpoints stay the same.", ur: "Duniya sirf sheher ka andaaz badalti hai. Raasta aur checkpoints wohi rehte hain." })}</p>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className="ss-tabs mb-4 lg:mb-3" aria-label={p({ en: "Courses", ur: "Courses" })}>
        {ordered.map((c) => {
          const id = courseIdOf(c.slug) ?? "excel";
          return (
            <Link key={c.slug} href={`/journey?course=${c.slug}`} aria-current={c.slug === slug ? "page" : undefined} data-course={id} className="focus-ring">
              <CourseTile id={id} size={22} /> {p(c.name)}
            </Link>
          );
        })}
      </nav>

      {previewW && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-gold-300 bg-gold-50 px-4 py-2.5 text-sm" role="status">
          <span><b>{p({ en: "Preview", ur: "Preview" })}: {p(previewW.name)}.</b> {p({ en: `Unlocks at ${previewW.xp} XP (${Math.max(0, previewW.xp - xp)} XP to go).`, ur: `${previewW.xp} XP par khulega (${Math.max(0, previewW.xp - xp)} XP baaqi).` })}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => pickWorld(world)}>{p({ en: "Back to my world", ur: "Apni duniya par wapas" })}</button>
        </div>
      )}

      <div className={`grid gap-5 ${listOpen ? "lg:grid-cols-[1fr_320px]" : "lg:grid-cols-[1fr_auto]"}`}>
        <div className="min-w-0">
          {!steps || !initItems ? (
            <div className="ss-jcanvas animate-pulse" aria-busy="true" />
          ) : steps.length === 0 ? (
            <p className="card p-6 text-muted">{p({ en: "This course has no journey map yet.", ur: "Is course ka journey map abhi nahi hai." })}</p>
          ) : view === "3d" ? (
            <JourneyCity3D
              ref={city}
              key={slug}
              course={cid}
              items={initItems}
              world={shown}
              selected={selected}
              view={back?.view ?? null}
              levelNames={{ beg: p(LV.beg), int: p(LV.int), adv: p(LV.adv) }}
              kindNames={{ lesson: p(KIND.lesson), practice: p(KIND.practice), sim: p(KIND.sim), project: p(KIND.project) }}
              onSelect={(i, again) => (again ? open(i) : setSelected(i))}
              onFail={() => setView("2d")}
              onReady={onCityReady}
              tapLabel={p({ en: "Tap to explore the map", ur: "Map dekhne ke liye tap karein" })}
              doneLabel={p({ en: "Done", ur: "Bas" })}
              legend={legend}
              zoomLabels={{ group: p({ en: "Map zoom", ur: "Map zoom" }), in: p({ en: "Zoom in", ur: "Zoom in" }), out: p({ en: "Zoom out", ur: "Zoom out" }), reset: p({ en: "Reset view", ur: "View reset karein" }), full: p({ en: "Full screen", ur: "Full screen" }), exitFull: p({ en: "Exit full screen", ur: "Full screen band karein" }) }}
              tools={
                <>
                  <button type="button" className="btn btn-sm" onClick={() => selected >= 0 && city.current?.select(selected, false)}><Ic name="target" className="h-4 w-4" /> {p({ en: "Focus", ur: "Focus" })}</button>
                  <button type="button" className="btn btn-sm" onClick={() => city.current?.reset()}><Ic name="map" className="h-4 w-4" /> {p({ en: "Show whole path", ur: "Poora raasta" })}</button>
                </>
              }
            />
          ) : (
            <Journey2D steps={steps} selected={selected} opening={opening} onChoose={choose} />
          )}
        </div>

        {/* Side: levels and the step list (keyboard-friendly) */}
        {/* desktop: the step list can be folded away to give the map more room */}
        {!listOpen && (
          <button type="button" onClick={() => toggleList(true)} className="card hidden h-[var(--jh)] w-12 flex-col items-center gap-3 py-4 text-sm font-bold hover:!border-[var(--cc)] lg:flex" aria-expanded={false} data-testid="journey-list-open" title={p({ en: "Show steps", ur: "Steps dikhayein" })}>
            <Ic name="list" className="h-4 w-4" />
            <span className="[writing-mode:vertical-rl]">{p({ en: "Steps", ur: "Steps" })} · {done}/{steps?.length ?? 0}</span>
          </button>
        )}
        <aside className={`min-w-0 space-y-4 lg:flex lg:h-[var(--jh)] lg:flex-col lg:gap-4 lg:space-y-0 ${listOpen ? "" : "lg:!hidden"}`}>
          <div className="card flex min-w-0 flex-col p-4 lg:min-h-0 lg:flex-1">
            <div className="mb-2 flex items-center justify-between gap-2">
              <PlatformBadges id={cid} />
              <span className="flex items-center gap-1.5">
                <span className="font-mono text-xs text-muted">{done}/{steps?.length ?? 0}</span>
                <button type="button" onClick={() => toggleList(false)} className="ss-iconbtn hidden !h-8 !w-8 lg:inline-grid" aria-expanded aria-label={p({ en: "Hide steps", ur: "Steps chhupayein" })} title={p({ en: "Hide steps", ur: "Steps chhupayein" })} data-testid="journey-list-close">
                  <Ic name="close" className="h-4 w-4" />
                </button>
              </span>
            </div>
            <ol className="max-h-[420px] min-w-0 space-y-3 overflow-y-auto overflow-x-hidden pr-1 lg:max-h-none lg:min-h-0 lg:flex-1">
              {(["beg", "int", "adv"] as const).map((l) => {
                const list = steps?.map((s, i) => [s, i] as const).filter(([s]) => s.lvl === l) ?? [];
                if (!list.length) return null;
                return (
                  <li key={l}>
                    <LevelPill level={l}>{p(LV[l])}</LevelPill>
                    <ol className="mt-1.5 grid min-w-0 grid-cols-1 gap-0.5">
                      {list.map(([s, i]) => (
                        <li key={s.id} className="min-w-0">
                          <button type="button" onClick={() => choose(i)} aria-current={selected === i ? "step" : undefined} title={s.title} className={`flex min-h-[36px] w-full min-w-0 items-center gap-2.5 rounded-[10px] px-2 py-1 text-left text-sm ${selected === i ? "bg-[var(--ct)] font-semibold" : "hover:bg-sand"}`}>
                            <StepDot st={s.st} />
                            <span className="min-w-0 flex-1 truncate">{s.title}</span>
                            <Ic name={KIND_ICON[s.kind]} className="h-4 w-4 shrink-0 text-muted" />
                          </button>
                        </li>
                      ))}
                    </ol>
                  </li>
                );
              })}
            </ol>
            {selected >= 0 && steps?.[selected] && (
              <button type="button" onClick={() => open(selected)} disabled={opening >= 0} className="btn btn-primary btn-sm mt-3 w-full min-w-0 !bg-[var(--cc)] !text-[#fff]" data-testid="journey-open">
                {opening === selected ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Ic name="arrow" className="h-4 w-4" />}
                <span className="min-w-0 truncate">{opening === selected ? p({ en: "Opening…", ur: "Khul raha hai…" }) : `${p({ en: "Open", ur: "Kholein" })}: ${steps[selected].title}`}</span>
              </button>
            )}
          </div>
        </aside>
      </div>
      <Celebrate open={celebrate != null} onClose={() => setCelebrate(null)} eyebrow={p({ en: "Level complete", ur: "Level mukammal" })} title={celebrate ? p(celebrate) : ""} text={p({ en: "The next district of your city is open.", ur: "Aap ke sheher ka agla hissa khul gaya." })} course={cid} />
    </div>
  );
}

function StepDot({ st }: { st: Step["st"] }) {
  if (st === "d") return <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--cc)] text-white"><Ic name="check" className="h-3.5 w-3.5" /></span>;
  if (st === "n") return <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-400 shadow-[0_0_0_4px_rgba(232,174,46,.25)]"><span className="h-2 w-2 rounded-full bg-white" /></span>;
  if (st === "l") return <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sand text-muted"><Ic name="lock" className="h-3 w-3" /></span>;
  return <span className="h-6 w-6 shrink-0 rounded-full border-2 border-line bg-white" />;
}

/** 2D list view of the same journey (fallback and keyboard view). Same progress and actions. */
function Journey2D({ steps, selected, opening, onChoose }: { steps: Step[]; selected: number; opening: number; onChoose: (i: number) => void }) {
  const { p } = useApp();
  const done = steps.filter((s) => s.st === "d").length;
  return (
    <div className="card overflow-y-auto !rounded-[22px] p-5 lg:h-[var(--jh)]" data-testid="journey-2d">
      <div className="ss-bar mb-4"><span style={{ width: `${Math.round((done / Math.max(1, steps.length)) * 100)}%` }} /></div>
      {(["beg", "int", "adv"] as const).map((l) => {
        const list = steps.map((s, i) => [s, i] as const).filter(([s]) => s.lvl === l);
        return (
          <section key={l} className="mb-5 last:mb-0">
            <LevelPill level={l}>{p(LV[l])}</LevelPill>
            <ol className="relative mt-3 space-y-2 pl-9 before:absolute before:bottom-3 before:left-[13px] before:top-3 before:w-[3px] before:rounded-full before:bg-[var(--ct)]">
              {list.map(([s, i]) => (
                <li key={s.id} className="relative">
                  <span className="absolute -left-9 top-1/2 -translate-y-1/2"><StepDot st={s.st} /></span>
                  <button type="button" onClick={() => onChoose(i)} aria-current={selected === i ? "step" : undefined} title={s.title} className={`card flex min-h-[52px] w-full items-center gap-3 px-4 py-2.5 text-left transition hover:-translate-y-px hover:!border-[var(--cc)] ${selected === i ? "!border-gold-400" : ""}`}>
                    <Ic name={KIND_ICON[s.kind]} className="h-4 w-4 shrink-0 text-[var(--cc)]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{s.title}</span>
                      <span className="block text-xs text-muted">{p(KIND[s.kind])}{s.st === "n" ? ` · ${p({ en: "Next step", ur: "Agla qadam" })}` : s.st === "d" ? ` · ${p({ en: "Done", ur: "Mukammal" })}` : ""}</span>
                    </span>
                    {opening === i ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted" aria-hidden /> : selected === i ? <span className="shrink-0 text-xs font-bold text-[var(--cc)]">{p({ en: "Tap again to open", ur: "Kholne ke liye dobara tap" })}</span> : <Ic name="arrow" className="h-4 w-4 shrink-0 text-muted" />}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
