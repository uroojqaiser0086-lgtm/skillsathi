"use client";
import { useEffect, useState } from "react";
import type { Submission } from "@/lib/types";
import * as progressService from "@/services/progressService";
import { useApp } from "./AppProvider";

/** Loads the learner's saved answers from the data source (Supabase or demo). */
export function useSubmissions(opts: { lessonId?: string } = {}) {
  const { user, stats } = useApp();
  const [subs, setSubs] = useState<Submission[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const version = `${user?.id}-${stats?.totalXp}-${stats?.lessonsCompleted}`;

  useEffect(() => {
    if (!user) return;
    let alive = true;
    progressService
      .getSubmissions(opts)
      .then((s) => alive && setSubs(s))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, opts.lessonId]);

  return { subs, error };
}
