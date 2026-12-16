"use client";
import Link from "next/link";
import { makeSubmitGuard } from "@/lib/answerKeys";
import { sessionResult, type SessionAnswer } from "@/lib/practiceResult";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bot, CheckCircle2, Crown, FlaskConical, Loader2, Lock, RotateCcw, Trophy, X, Zap } from "lucide-react";
import { lessonStates } from "@/lib/path";
import type { Bi, GradeResponse, GradeSuccess, PublicExercise, PublicLesson } from "@/lib/types";
import { submitAnswer } from "@/services/evaluationService";
import * as progressService from "@/services/progressService";
import { useApp } from "../AppProvider";
import type { LessonBundleClient } from "../lessonTypes";
import { SampleSheet } from "../SampleSheet";
import { useSubmissions } from "../useSubmissions";
import { ProgressBar } from "../ui";
import { ChoiceInput, WrittenInput } from "./ExerciseInputs";
import { FeedbackPanel } from "./FeedbackPanel";
import { sathiBus } from "../nav/sathiBus";
import { SathiMascot } from "../sathi/SathiMascot";
import { courseIdOf } from "../ds/course";
import { confetti } from "../ds/motion";

type Slot = { draft: string; result: GradeResponse | null; busy: boolean; followUp: string };

const TYPE_LABEL: Record<PublicExercise["type"], Bi> = {
  mcq: { en: "Multiple choice", ur: "Multiple choice" },
  true_false: { en: "True or false", ur: "Sahi ya ghalat" },
  short: { en: "Short written answer", ur: "Chhota likhit jawab" },
  scenario: { en: "Scenario", ur: "Scenario" },
};

/** Mistake Gym mode: questions come from many lessons; nothing is "completed". */
export type GymMode = {
  lessonOf: Record<string, string>;
  sheetOf: Record<string, PublicLesson["sheet"]>;
  backHref: string;
};

export function Practice({ bundle, gym }: { bundle: LessonBundleClient; gym?: GymMode }) {
  const { t, p, progress, refresh, adminPreview, appSettings } = useApp();
  const { course, lesson, next } = bundle;
  const exercises = useMemo(() => lesson.exercises ?? [], [lesson.exercises]);
  const { subs } = useSubmissions({ lessonId: lesson.id });
  const [i, setI] = useState(0);
  const [slots, setSlots] = useState<Record<string, Slot>>({});
  const [finished, setFinished] = useState<null | { completed: boolean; score: number | null; preview?: boolean }>(null);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  const state = gym ? "available" : lessonStates(course, progress, adminPreview || appSettings.sequentialLessons[course.slug] === false, appSettings.lessonPrereqs).get(lesson.id) ?? "locked";
  const ex = exercises[i];
  const slot: Slot = (ex && slots[ex.id]) || { draft: "", result: null, busy: false, followUp: "" };
  const result = slot.result;
  const success = result && result.ok ? (result as GradeSuccess) : null;
  const lockedInput = slot.busy || Boolean(success);

  // Exercises answered before (saved), so the learner can see what is already done.
  const answeredBefore = useMemo(() => new Set((gym ? [] : subs ?? []).filter((s) => s.verdict !== "unsure").map((s) => s.exerciseId)), [subs]);
  const answeredNow = exercises.filter((e) => {
    const r = slots[e.id]?.result;
    return r && r.ok && r.verdict !== "unsure";
  }).length;
  const doneCount = exercises.filter((e) => answeredBefore.has(e.id) || (slots[e.id]?.result?.ok && (slots[e.id]?.result as GradeSuccess).verdict !== "unsure")).length;
  const [sessionXp, setSessionXp] = useState(0);
  const submitGuard = useRef(makeSubmitGuard());

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [i]);

  function update(id: string, patch: Partial<Slot>) {
    setSlots((s) => ({ ...s, [id]: { ...(s[id] ?? { draft: "", result: null, busy: false, followUp: "" }), ...patch } }));
  }

  async function check(answerOverride?: string) {
    if (!ex) return;
    const answer = answerOverride ?? slot.draft;
    if (!answer.trim()) return;
    if (!submitGuard.current.start(ex.id)) return;
    update(ex.id, { busy: true, result: null });
    sathiBus.emit("think");
    let r: Awaited<ReturnType<typeof submitAnswer>>;
    try {
      r = await submitAnswer({ exerciseId: ex.id, exerciseSlug: ex.slug, lessonId: gym ? gym.lessonOf[ex.id] : lesson.id }, answer);
    } finally {
      submitGuard.current.end(ex.id);
    }
    update(ex.id, { busy: false, result: r, draft: answer, followUp: "" });
    if (r.ok) sathiBus.emit(r.verdict === "correct" ? "celebrate" : r.verdict === "unsure" ? "think" : "sad");
    if (r.ok) {
      setSessionXp((x) => x + r.xpAwarded);
      refresh();
    }
  }

  function retry() {
    if (!ex) return;
    update(ex.id, { result: null });
  }

  async function finish() {
    if (gym) {
      const fixed = exercises.filter((e) => {
        const r = slots[e.id]?.result;
        return r && r.ok && r.verdict === "correct";
      }).length;
      setFinished({ completed: true, score: exercises.length ? Math.round((fixed / exercises.length) * 100) : 0 });
      await refresh();
      return;
    }
    if (adminPreview) {
      // Admin Preview grades answers without saving them, so show this session's result instead.
      const latest = Object.fromEntries(exercises.map((e) => [e.id, slots[e.id]?.result as SessionAnswer]));
      const r = sessionResult(exercises.map((e) => e.id), latest);
      setFinished({ completed: r.completed, score: r.score, preview: true });
      return;
    }
    setFinishing(true);
    setFinishError(null);
    try {
      const r = await progressService.completeLesson(
        lesson.id,
        exercises.map((e) => e.id),
      );
      setFinished(r);
      await refresh();
    } catch (e) {
      setFinishError(e instanceof Error ? e.message : t("genericError"));
    } finally {
      setFinishing(false);
    }
  }

  if (state === "locked") {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-muted" aria-hidden />
        <p className="mt-3 text-muted">{t("lockedHint")}</p>
        <Link href={`/learn/${course.slug}`} className="btn btn-primary mt-6">
          {t("backToPath")}
        </Link>
      </div>
    );
  }

  // ---------------------------------------------------------------- results screen
  if (finished) {
    return (
      <div className="mx-auto max-w-lg pop-in" data-testid="results" data-course={courseIdOf(course.slug) ?? undefined}>
        {finished.completed && <ConfettiOnce />}
        <div className="card overflow-hidden !rounded-[24px] text-center">
          <div className={`relative p-8 ${finished.completed ? "ss-dark-panel !rounded-none" : "bg-gold-400 text-[#2b1e02]"}`}>
            <div className="mx-auto h-[150px] w-[180px]"><SathiMascot course={courseIdOf(course.slug)} size={150} pose={finished.completed ? "celebrate" : "support"} greet /></div>
            <h1 className={`mt-2 text-3xl font-bold ${finished.completed ? "text-white" : ""}`}>{gym ? p({ en: "Workout done!", ur: "Workout mukammal!" }) : finished.completed ? t("lessonComplete") : t("results")}</h1>
            <p className={`mt-1 ${finished.completed ? "text-[#b3c3c1]" : ""}`}>{p(lesson.title)}</p>
          </div>
          <div className="grid grid-cols-2 divide-x divide-line border-b border-line">
            <div className="p-5">
              <p className="flex items-center justify-center gap-1 font-mono text-3xl font-bold text-gold-700" data-testid="session-xp">
                <Zap className="h-6 w-6" aria-hidden /> {sessionXp}
              </p>
              <p className="text-sm font-semibold text-muted">{t("xpEarned")}</p>
            </div>
            <div className="p-5">
              <p className="font-mono text-3xl font-bold text-jade-700" data-testid="lesson-score">{finished.score ?? "-"}{finished.score !== null && "%"}</p>
              <p className="text-sm font-semibold text-muted">{gym ? p({ en: "Mistakes fixed", ur: "Ghaltiyan theek" }) : t("accuracy")}</p>
            </div>
          </div>
          {finished.preview && (
            <p className="p-5 text-sm text-muted" data-testid="preview-result-note">
              {p({ en: "Admin Preview: this result is from your answers in this session only. Scores, XP and progress are not recorded.", ur: "Admin Preview: yeh nateeja sirf is session ke jawabon se hai. Score, XP aur progress record nahi hote." })}
            </p>
          )}
          {!finished.completed && <p className="p-5 text-sm text-muted">{finished.preview ? p({ en: "Answer every question to see a score.", ur: "Score dekhne ke liye har sawal ka jawab dein." }) : t("lessonNotComplete")}</p>}
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:justify-center">
            <button
              className="btn btn-ghost"
              onClick={() => {
                setFinished(null);
                setI(0);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden /> {t("practiseAgain")}
            </button>
            {gym ? (
              <Link href={gym.backHref} className="btn btn-primary" data-testid="gym-back-btn">
                {p({ en: "Back to the Gym", ur: "Gym par wapas" })}
              </Link>
            ) : finished.completed && next ? (
              <Link href={`/learn/${course.slug}/${next.slug}`} className="btn btn-primary" data-testid="next-lesson-btn">
                {t("nextLesson")} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <Link href={`/learn/${course.slug}`} className="btn btn-primary">
                {t("backToPath")}
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!ex) return <p className="text-muted">{t("noHistory")}</p>;

  // ---------------------------------------------------------------- question screen
  const isLast = i === exercises.length - 1;
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <Link href={gym ? gym.backHref : `/learn/${course.slug}/${lesson.slug}`} aria-label={t("back")} className="ss-iconbtn focus-ring shrink-0">
          <X className="h-6 w-6" aria-hidden />
        </Link>
        <ProgressBar value={(doneCount / exercises.length) * 100} label={t("answered")} />
        <span className="ss-xp shrink-0">
          <Zap className="h-4 w-4" aria-hidden /> {sessionXp}
        </span>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow" data-testid="question-counter">
          {t("question")} {i + 1} {t("of")} {exercises.length} · {p(TYPE_LABEL[ex.type])}
        </p>
        {/* a marking label only on written answers; choices and numbers are checked exactly */}
        {(ex.checkType === "rubric" || ex.checkType === "formula") && (
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold ${ex.aiMarked ? "bg-iris-100 text-iris-700" : "bg-sand text-muted"}`}
            title={ex.aiMarked ? t("sourceAi") : t("sourceDemo")}
          >
            {ex.aiMarked ? <Bot className="h-3.5 w-3.5" aria-hidden /> : <FlaskConical className="h-3.5 w-3.5" aria-hidden />}
            {ex.aiMarked ? t("aiBadge") : t("demoBadge")}
          </span>
        )}
      </div>

      <div className="card pop-in mt-3 !rounded-[22px] p-5 sm:p-7" key={ex.id} data-course={courseIdOf(course.slug) ?? undefined}>
        <div className="float-right -mr-2 -mt-3 ml-3 hidden h-24 w-24 sm:block"><SathiMascot course={courseIdOf(course.slug)} size={96} pose="explain" /></div>
        {(gym ? gym.sheetOf[ex.id] : lesson.sheet) && usesSheet(ex) && (
          <details className="mb-4" open>
            <summary className="cursor-pointer text-sm font-bold text-jade-700">{t("sampleSheet")}</summary>
            <div className="mt-2">
              <SampleSheet sheet={(gym ? gym.sheetOf[ex.id] : lesson.sheet)!} caption={t("sampleSheet")} />
            </div>
          </details>
        )}
        {/* the note comes after the sheet, so "the sample sheet above" is true */}
        {ex.scenario && <p className="mb-3 rounded-[12px] border border-line bg-sand p-3 text-sm leading-relaxed">{p(ex.scenario)}</p>}
        <h1 className="text-xl font-bold leading-snug sm:text-2xl" data-testid="question-text">
          {p(ex.question)}
        </h1>
        {answeredBefore.has(ex.id) && !result && (
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-jade-700">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {p({ en: "You answered this before. Answer again to improve.", ur: "Aap pehle jawab de chuke hain. Behtar karne ke liye dobara dein." })}
          </p>
        )}

        <div className="mt-5">
          {ex.checkType === "choice" ? (
            <ChoiceInput ex={ex} value={slot.draft} onChange={(v) => update(ex.id, { draft: v })} locked={lockedInput} verdict={success?.verdict} />
          ) : (
            <WrittenInput ex={ex} value={slot.draft} onChange={(v) => update(ex.id, { draft: v })} locked={lockedInput} onSubmit={() => check()} />
          )}
        </div>

        {slot.busy && (
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-muted" aria-live="polite">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t("marking")}
          </p>
        )}

        {result && !result.ok && (
          <div role="alert" className="mt-5 rounded-[16px] border border-coral-200 bg-coral-50 p-4" data-testid="grade-error" data-code={result.code}>
            <p className="font-bold text-coral-700">{result.code === "limit_reached" ? t("limitReached") : p(result.message)}</p>
            {result.code === "limit_reached" && (
              <>
                <p className="mt-1 text-sm">{p(result.message)}</p>
                <Link href="/pricing" className="btn btn-gold btn-sm mt-3">
                  <Crown className="h-4 w-4" aria-hidden /> {t("upgrade")}
                </Link>
              </>
            )}
          </div>
        )}

        {success && (
          <div className="mt-5">
            <FeedbackPanel result={success} written={ex.checkType === "rubric" || ex.checkType === "formula"} />
            {success.verdict === "unsure" && success.follow && (
              <div className="mt-4">
                <label className="block">
                  <span className="mb-1 block text-sm font-bold">{t("answerFollowUp")}</span>
                  <textarea
                    className="input"
                    rows={3}
                    value={slot.followUp}
                    onChange={(e) => update(ex.id, { followUp: e.target.value })}
                    data-testid="follow-up-input"
                    maxLength={1000}
                  />
                </label>
                <button
                  className="btn btn-primary mt-3"
                  disabled={!slot.followUp.trim() || slot.busy}
                  onClick={() => check(`${slot.draft}\n\n${slot.followUp.trim()}`)}
                  data-testid="follow-up-submit"
                >
                  {t("submit")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button className="btn btn-ghost" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0} data-testid="prev-btn">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {t("previous")}
        </button>
        <div className="flex flex-wrap gap-3">
          {success && success.verdict !== "correct" && (
            <button className="btn btn-ghost" onClick={retry} data-testid="retry-btn">
              <RotateCcw className="h-4 w-4" aria-hidden /> {t("tryAgain")}
            </button>
          )}
          {result && !result.ok && (result.code === "grading_failed" || result.code === "rate_limited" || result.code === "guard_error") && (
            <button className="btn btn-ghost" onClick={() => check()} data-testid="retry-btn">
              <RotateCcw className="h-4 w-4" aria-hidden /> {t("tryAgain")}
            </button>
          )}
          {!success && !(result && !result.ok) && (
            <>
              {!isLast && (
                <button className="btn btn-ghost" onClick={() => setI((x) => x + 1)} disabled={slot.busy}>
                  {t("skip")}
                </button>
              )}
              <button className="btn btn-primary" onClick={() => check()} disabled={!slot.draft.trim() || slot.busy} data-testid="check-btn">
                {slot.busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {t("submit")}
              </button>
            </>
          )}
          {(success || (result && !result.ok)) &&
            (isLast ? (
              <button className="btn btn-primary" onClick={finish} disabled={finishing} data-testid="finish-btn">
                {finishing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {t("finish")}
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => setI((x) => x + 1)} data-testid="continue-btn">
                {t("continue")} <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            ))}
          {isLast && !success && !(result && !result.ok) && answeredNow + answeredBefore.size > 0 && (
            <button className="btn btn-ghost" onClick={finish} disabled={finishing || slot.busy}>
              {t("finish")}
            </button>
          )}
        </div>
      </div>
      {finishError && (
        <p role="alert" className="mt-3 text-sm font-semibold text-coral-600">
          {finishError}
        </p>
      )}
    </div>
  );
}

/** Plays one confetti burst when the results screen appears (skipped with reduced motion). */
function ConfettiOnce() {
  useEffect(() => {
    confetti();
  }, []);
  return null;
}

/** Questions that work on the lesson's sample sheet: formula and number answers, and any question that mentions the sheet. */
export function usesSheet(ex: { checkType: string; question: { en: string }; scenario?: { en: string } | null }): boolean {
  if (ex.checkType === "formula" || ex.checkType === "number") return true;
  return /\bsheet\b/i.test(ex.question.en) || /\bsheet\b/i.test(ex.scenario?.en ?? "");
}
