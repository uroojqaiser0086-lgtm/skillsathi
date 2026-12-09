"use client";
import { useEffect, useState } from "react";
import { listXp, type FlXpRow } from "@/services/freelanceService";
import { useApp } from "../AppProvider";

/** Freelancing Lab XP rows (for the daily goal on the SkillSathi home); reloads when XP changes. */
export function useFreelanceXp() {
  const { user, stats } = useApp();
  const [rows, setRows] = useState<FlXpRow[] | null>(null);
  const version = `${user?.id}-${stats?.totalXp}`;
  useEffect(() => {
    if (!user) return;
    let alive = true;
    listXp()
      .then((r) => alive && setRows(r))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  return rows;
}
