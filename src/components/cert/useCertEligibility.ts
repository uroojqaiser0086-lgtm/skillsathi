"use client";
// Course certificate eligibility (lib/certRule): every Learn lesson done AND every graded practice
// lesson passed. Shared by the course page card and the completion page.
import { useEffect, useMemo, useState } from "react";
import { learnFor } from "@content/learn";
import { earnedSkills } from "@/lib/certRule";
import { courseCompletion } from "@/lib/path";
import type { PublicCourse } from "@/lib/types";
import { loadLearnDone } from "@/services/learnService";
import { useApp } from "../AppProvider";

export function useCertEligibility(course: PublicCourse) {
  const { progress } = useApp();
  const graded = courseCompletion(course, progress);
  const learnModules = useMemo(() => (learnFor(course.slug)?.modules ?? []).map((m) => ({ title: m.title, lessonIds: m.lessons.map((l) => l.id) })), [course.slug]);
  const learnIds = useMemo(() => new Set(learnModules.flatMap((m) => m.lessonIds)), [learnModules]);
  const [learnDone, setLearnDone] = useState<Set<string> | null>(null);
  useEffect(() => {
    loadLearnDone()
      .then((s) => setLearnDone(new Set([...s].filter((x) => learnIds.has(x)))))
      .catch(() => setLearnDone(new Set()));
  }, [learnIds]);
  const learn = { done: learnDone?.size ?? 0, total: learnIds.size };
  const gradedReady = graded.total > 0 && graded.done >= graded.total;
  const learnReady = learnDone !== null && learn.done >= learn.total;
  return {
    graded,
    learn,
    loaded: learnDone !== null,
    gradedReady,
    learnReady,
    ready: gradedReady && learnReady,
    skills: learnDone ? earnedSkills(course, progress, learnModules, learnDone) : [],
  };
}
