"use client";
import { useCallback, useEffect, useState } from "react";
import { loadDesignState, type DsState } from "@/services/designService";
import { useApp } from "../AppProvider";

/** Design Studio progress and XP rows; reloads when the learner's XP changes. */
export function useDesignState() {
  const { user, stats } = useApp();
  const [state, setState] = useState<DsState | null>(null);
  const [error, setError] = useState(false);
  const version = `${user?.id}-${stats?.totalXp}`;
  const reload = useCallback(() => {
    if (!user) return;
    loadDesignState()
      .then((s) => {
        setState(s);
        setError(false);
      })
      .catch(() => setError(true));
  }, [user]);
  useEffect(() => {
    reload();
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  return { state, error, reload };
}
