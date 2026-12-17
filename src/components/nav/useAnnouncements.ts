"use client";
// One shared copy of the learner's announcements for the bell, the important-update banner and
// the home card, so they always agree and the list is fetched once per page load.
import { useEffect, useSyncExternalStore } from "react";
import * as svc from "@/services/announcementService";
import type { Announcement } from "@/services/announcementService";
import { useApp } from "../AppProvider";

let items: Announcement[] = [];
let loadedFor: string | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const set = (next: Announcement[]) => {
  items = next;
  emit();
};

async function load(userId: string) {
  loadedFor = userId;
  try {
    set(await svc.listAnnouncements());
  } catch {
    set([]);
  }
}

export function useAnnouncements() {
  const { user } = useApp();
  const list = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => items,
    () => items,
  );
  useEffect(() => {
    if (user && loadedFor !== user.id) void load(user.id);
    if (!user && loadedFor) {
      loadedFor = null;
      set([]);
    }
  }, [user]);

  const markRead = (ids: string[]) => {
    set(items.map((a) => (ids.includes(a.id) ? { ...a, read: true } : a)));
    void svc.markRead(ids);
  };
  const dismiss = (id: string) => {
    set(items.map((a) => (a.id === id ? { ...a, read: true, dismissed: true } : a)));
    void svc.dismiss(id);
  };
  const visible = list.filter((a) => !a.dismissed);
  return {
    all: visible,
    unread: visible.filter((a) => !a.read),
    /** an unread important update, for the compact banner */
    urgent: visible.find((a) => a.priority === "important" && !a.read) ?? null,
    markRead,
    dismiss,
  };
}
