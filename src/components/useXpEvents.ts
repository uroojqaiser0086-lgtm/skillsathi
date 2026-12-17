"use client";
import { useEffect, useState } from "react";
import type { XpEvent } from "@/lib/xp/ledger";
import { loadXpEvents } from "@/services/xpService";
import { useApp } from "./AppProvider";

/** All XP the learner has earned, from every source. Reloads whenever total XP changes. */
export function useXpEvents() {
  const { user, stats } = useApp();
  const [events, setEvents] = useState<XpEvent[] | null>(null);
  const version = `${user?.id}-${stats?.totalXp}`;
  useEffect(() => {
    if (!user) return;
    let alive = true;
    loadXpEvents()
      .then((e) => alive && setEvents(e))
      .catch(() => alive && setEvents([]));
    return () => {
      alive = false;
    };
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  return events;
}
