"use client";
import { useCallback, useEffect, useState } from "react";
import { loadActivityState, type ActState } from "@/services/activityService";
import { useApp } from "../AppProvider";

/** Practice activity progress for one lab and XP rows; reloads when the learner's XP changes. */
export function useActivityState(lab: string) {
  const { user, stats } = useApp();
  const [state, setState] = useState<ActState | null>(null);
  const [error, setError] = useState(false);
  const version = `${user?.id}-${stats?.totalXp}`;
  const reload = useCallback(() => {
    if (!user) return;
    loadActivityState(lab)
      .then((s) => {
        setState(s);
        setError(false);
      })
      .catch(() => setError(true));
  }, [user, lab]);
  useEffect(() => {
    reload();
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  return { state, error, reload };
}
