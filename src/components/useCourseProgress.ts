"use client";
// The learner's saved progress from every source (Learn lessons, graded practice, labs) plus the
// courses they chose, for all pages that show progress. Reloads when XP changes.
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CourseChoice, PublicCourse } from "@/lib/types";
import type { Best } from "@/lib/portfolio/report";
import { courseProgress, isEnrolled, type SavedProgress } from "@/lib/progress/course";
import { listCourseChoices } from "@/services/courseChoiceService";
import { loadLearnLog, type LearnDone } from "@/services/learnService";
import { loadAllBest } from "@/services/portfolioService";
import { useApp } from "./AppProvider";

type Loaded = { log: LearnDone[]; best: Record<string, Best>; choices: CourseChoice[] };

export function useCourseProgress(courses: PublicCourse[]) {
  const { user, stats, progress, learnReady } = useApp();
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [n, setN] = useState(0);
  const version = `${user?.id}-${stats?.totalXp}-${stats?.lessonsCompleted}-${n}`;
  useEffect(() => {
    if (!user) return;
    let alive = true;
    Promise.all([loadLearnLog(), loadAllBest(), listCourseChoices()])
      .then(([log, best, choices]) => {
        if (!alive) return;
        setFailed(false);
        setData({ log, best, choices });
      })
      .catch((e) => {
        console.error("[progress] could not load", e instanceof Error ? e.message : e);
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const on = () => setN((x) => x + 1);
    window.addEventListener("ss-progress-changed", on);
    return () => window.removeEventListener("ss-progress-changed", on);
  }, []);

  const saved = useMemo<SavedProgress>(() => ({ progress, learnDone: new Set((data?.log ?? []).map((x) => x.id)), best: data?.best ?? {} }), [progress, data]);
  // learnReady: the lesson list itself can be replaced once the published version has loaded
  const byCourse = useMemo(() => Object.fromEntries(courses.map((c) => [c.slug, courseProgress(c, saved)])), [courses, saved, learnReady]); // eslint-disable-line react-hooks/exhaustive-deps
  const choices = useMemo(() => data?.choices ?? [], [data]);
  const enrolled = useMemo(() => courses.filter((c) => isEnrolled(c.slug, choices, byCourse[c.slug])), [courses, choices, byCourse]);
  return {
    loaded: data !== null,
    failed,
    saved,
    log: data?.log ?? [],
    byCourse,
    choices,
    enrolled,
    setChoices: useCallback((c: CourseChoice[]) => setData((d) => (d ? { ...d, choices: c } : d)), []),
    reload: useCallback(() => setN((x) => x + 1), []),
  };
}
