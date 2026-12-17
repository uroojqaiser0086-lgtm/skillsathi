"use client";
// Admin announcements for learners (records from the announcements table, never placeholder text):
// - AnnouncementBell: bell in the top bar with an unread count and the announcement centre.
// - AnnouncementBar: a compact banner, only for an unread *important* update.
// - AnnouncementsCard: up to two unread updates on the home page.
import { useEffect, useRef, useState } from "react";
import { Bell, Check, Info, Megaphone, PartyPopper, TriangleAlert, X } from "lucide-react";
import type { Announcement } from "@/services/announcementService";
import { useApp } from "../AppProvider";
import { useAnnouncements } from "./useAnnouncements";

const toneCls = (a: Announcement) =>
  a.tone === "warning" ? "bg-gold-100 text-gold-800" : a.tone === "success" ? "bg-jade-100 text-jade-800" : "bg-iris-100 text-iris-800";
const ToneIcon = ({ a, className }: { a: Announcement; className?: string }) => {
  const I = a.tone === "warning" ? TriangleAlert : a.tone === "success" ? PartyPopper : Info;
  return <I className={className} aria-hidden />;
};

export function AnnouncementBar() {
  const { p } = useApp();
  const { urgent, markRead } = useAnnouncements();
  if (!urgent) return null;
  return (
    <div className={`${toneCls(urgent)} text-sm`} role="status" data-testid="announcement">
      <div className="mx-auto flex max-w-[1400px] items-start gap-2 px-4 py-2">
        <ToneIcon a={urgent} className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="min-w-0 flex-1">
          <span className="mr-1.5 rounded bg-white/60 px-1.5 py-0.5 text-[11px] font-bold uppercase">{p({ en: "Important", ur: "Zaroori" })}</span>
          <b>{p(urgent.title)}</b> {p(urgent.body)}
        </p>
        <button onClick={() => markRead([urgent.id])} className="shrink-0 rounded-lg bg-white/60 px-2 py-0.5 text-xs font-bold hover:bg-white" data-testid="announcement-ack">
          {p({ en: "Got it", ur: "Theek hai" })}
        </button>
      </div>
    </div>
  );
}

function Item({ a, compact = false }: { a: Announcement; compact?: boolean }) {
  const { p } = useApp();
  const { markRead, dismiss } = useAnnouncements();
  return (
    <li className={`rounded-xl border-2 p-3 ${a.read ? "border-line" : "border-jade-300 bg-jade-50/40"}`} data-testid={`announcement-${a.id}`}>
      <div className="flex items-start gap-2">
        <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${toneCls(a)}`}><ToneIcon a={a} className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">
            {!a.read && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-jade-600 align-middle" aria-label={p({ en: "Unread", ur: "Nahi parha" })} />}
            {a.priority === "important" && <span className="mr-1.5 rounded bg-gold-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gold-800">{p({ en: "Important", ur: "Zaroori" })}</span>}
            {p(a.title)}
          </p>
          <p className={`mt-0.5 text-sm text-muted ${compact ? "line-clamp-2" : ""}`}>{p(a.body)}</p>
          <p className="mt-1 text-[11px] text-muted">{new Date(a.startsAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</p>
        </div>
      </div>
      <div className="mt-2 flex justify-end gap-1.5">
        {!a.read && (
          <button onClick={() => markRead([a.id])} className="ss-chip !min-h-[32px] !text-xs"><Check className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Mark as read", ur: "Parh liya" })}</button>
        )}
        {a.priority !== "important" && (
          <button onClick={() => dismiss(a.id)} className="ss-chip !min-h-[32px] !text-xs"><X className="h-3.5 w-3.5" aria-hidden /> {p({ en: "Dismiss", ur: "Hatayein" })}</button>
        )}
      </div>
    </li>
  );
}

export function AnnouncementBell() {
  const { p } = useApp();
  const { all, unread, markRead } = useAnnouncements();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", off);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={p({ en: `Announcements, ${unread.length} unread`, ur: `Elaanaat, ${unread.length} nahi parhe` })}
        className="ss-iconbtn focus-ring relative"
        data-testid="announcement-bell"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden />
        {unread.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral-600 px-1 text-[10px] font-bold text-white" data-testid="announcement-count">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </button>
      {open && (
        <div className="ss-dropdown right-0 !w-[min(360px,calc(100vw-24px))] !p-3" role="dialog" aria-label={p({ en: "Announcements", ur: "Elaanaat" })} data-testid="announcement-centre">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-bold">{p({ en: "Announcements", ur: "Elaanaat" })}</p>
            {unread.length > 0 && (
              <button onClick={() => markRead(unread.map((a) => a.id))} className="text-xs font-bold text-jade-700 hover:underline">{p({ en: "Mark all as read", ur: "Sab parh liye" })}</button>
            )}
          </div>
          {all.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted">{p({ en: "No announcements right now.", ur: "Abhi koi elaan nahi." })}</p>
          ) : (
            <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-0.5">{all.map((a) => <Item key={a.id} a={a} />)}</ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Home page: up to two unread updates (the important one also shows as a banner). */
export function AnnouncementsCard() {
  const { p } = useApp();
  const { unread } = useAnnouncements();
  if (!unread.length) return null;
  return (
    <section className="card p-4" data-testid="home-announcements">
      <h2 className="flex items-center gap-2 font-bold"><Megaphone className="h-4 w-4 text-jade-700" aria-hidden /> {p({ en: "Updates from your course team", ur: "Course team ki taraf se updates" })}</h2>
      <ul className="mt-2 space-y-2">{unread.slice(0, 2).map((a) => <Item key={a.id} a={a} compact />)}</ul>
      {unread.length > 2 && <p className="mt-2 text-xs text-muted">{p({ en: `${unread.length - 2} more in the bell at the top.`, ur: `${unread.length - 2} aur upar bell mein.` })}</p>}
    </section>
  );
}

export function SuspendedNotice() {
  const { p, profile, signOut } = useApp();
  if (!profile?.suspended) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-cream p-6" role="alertdialog" aria-modal="true" aria-labelledby="susp-h">
      <div className="card max-w-md p-8 text-center">
        <h1 id="susp-h" className="text-2xl font-extrabold">{p({ en: "Account paused", ur: "Account rok diya gaya" })}</h1>
        <p className="mt-2 text-muted">{p({ en: "Your SkillSathi account has been paused by an administrator. Your work is safe. Please contact your course team.", ur: "Admin ne aap ka SkillSathi account rok diya hai. Aap ka kaam mehfooz hai. Apni course team se rabta karein." })}</p>
        <button className="btn btn-ghost mt-5" onClick={() => signOut()}>{p({ en: "Log out", ur: "Log out" })}</button>
      </div>
    </div>
  );
}
