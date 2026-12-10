"use client";
import { useCallback, useEffect, useState } from "react";
import { loadExcelState, type XlState } from "@/services/excelService";
import { useApp } from "../AppProvider";

/** Excel Lab progress and XP rows; reloads when the learner's XP changes. */
export function useExcelState() {
  const { user, stats } = useApp();
  const [state, setState] = useState<XlState | null>(null);
  const [error, setError] = useState(false);
  const version = `${user?.id}-${stats?.totalXp}`;
  const reload = useCallback(() => {
    if (!user) return;
    loadExcelState()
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
