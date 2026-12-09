"use client";
import { useEffect, useState } from "react";
import * as labService from "@/services/labService";
import { useApp } from "../AppProvider";

/** The learner's Marketing Lab runs; reloads when XP changes (after a launch). */
export function useLabRuns() {
  const { user, stats } = useApp();
  const [runs, setRuns] = useState<labService.LabRunSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const version = `${user?.id}-${stats?.totalXp}`;
  useEffect(() => {
    if (!user) return;
    let alive = true;
    labService
      .listRuns()
      .then((r) => alive && setRuns(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  return { runs, error };
}
