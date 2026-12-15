"use client";
// Weekly league: learners ranked by XP earned since Monday (Pakistan time).
import { EmptyIllustration } from "@/components/brand/EmptyIllustration";
import Link from "next/link";
import { Avatar } from "./brand/Avatar";
import { useEffect, useState } from "react";
import { Crown, Loader2, Timer, Trophy, Zap } from "lucide-react";
import { weeklyLeaderboard, type LeaderRow } from "@/services/leagueService";
import { useApp } from "./AppProvider";
import { PageTitle } from "./ui";

/** Weekly tiers, named after Pakistani favourites. */
export const TIERS = [
  { min: 300, name: "Nihari League", emoji: "🍲" },
  { min: 150, name: "Biryani League", emoji: "🍛" },
  { min: 50, name: "Samosa League", emoji: "🥟" },
  { min: 0, name: "Chai League", emoji: "☕" },
];
export const tierFor = (xp: number) => TIERS.find((t) => xp >= t.min) ?? TIERS[TIERS.length - 1];

/** Time left until Monday 00:00 in Pakistan (UTC+5, no daylight saving). */
function untilReset(now = new Date()) {
  const pk = new Date(now.getTime() + 5 * 3600_000);
  const day = (pk.getUTCDay() + 6) % 7; // Monday = 0
  const next = Date.UTC(pk.getUTCFullYear(), pk.getUTCMonth(), pk.getUTCDate() + (7 - day)) - 5 * 3600_000;
  const ms = next - now.getTime();
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  return { d, h };
}

export function useLeaderboard() {
  const { stats, profile } = useApp();
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    weeklyLeaderboard()
      .then((r) => alive && setRows(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [stats?.totalXp]);
  return { rows, error };
}

const MEDAL = ["🥇", "🥈", "🥉"];

export function Leaderboard() {
  const { p, profile } = useApp();
  const { rows, error } = useLeaderboard();
  const me = rows?.find((r) => r.isMe);
  const myXp = me?.xp ?? 0;
  const tier = tierFor(myXp);
  const nextTier = [...TIERS].reverse().find((t) => t.min > myXp);
  const reset = untilReset();
  const top = (rows ?? []).filter((r) => r.rank <= 20);

  return (
    <div className="mx-auto max-w-3xl" data-testid="league-page">
      <PageTitle icon={<Trophy />} mascot="cheer" sub={p({ en: "Earn XP this week to climb. The table resets every Monday.", ur: "Is hafte XP kamayein aur upar jayein. Table har Monday reset hota hai." })}>
        <span className="inline-flex items-center gap-2">
          <Trophy className="h-8 w-8 text-gold-500" aria-hidden /> {p({ en: "Weekly league", ur: "Haftawar league" })}
        </span>
      </PageTitle>
      {error && <p className="mb-4 rounded-xl bg-coral-50 p-3 text-sm text-coral-700">{error}</p>}

      <section className="jaali overflow-hidden rounded-[1.5rem] bg-jade-700 p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-jade-100">{p({ en: "You are in", ur: "Aap hain" })}</p>
            <p className="mt-1 text-3xl font-extrabold" data-testid="my-tier">
              {tier.emoji} {tier.name}
            </p>
            <p className="mt-1 text-jade-50">
              {me ? p({ en: `Rank #${me.rank} with ${myXp} XP this week`, ur: `Is hafte ${myXp} XP ke saath #${me.rank}` }) : p({ en: "No XP yet this week. Answer one question to join.", ur: "Is hafte abhi XP nahi. Ek sawal ka jawab dein aur shamil hon." })}
            </p>
            {nextTier && (
              <p className="mt-1 text-sm text-gold-200">
                {p({ en: `${nextTier.min - myXp} XP more to reach ${nextTier.emoji} ${nextTier.name}`, ur: `${nextTier.emoji} ${nextTier.name} tak ${nextTier.min - myXp} XP aur` })}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white/15 px-4 py-3 text-center">
            <Timer className="mx-auto h-5 w-5" aria-hidden />
            <p className="mt-1 text-lg font-extrabold">{reset.d}d {reset.h}h</p>
            <p className="text-xs text-jade-100">{p({ en: "until reset", ur: "reset mein" })}</p>
          </div>
        </div>
      </section>

      <section className="card mt-5 p-5">
        {!rows ? (
          <p className="flex items-center gap-2 text-muted"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {p({ en: "Loading…", ur: "Load ho raha hai…" })}</p>
        ) : top.length === 0 ? (
          <EmptyIllustration pose="cheer" title={p({ en: "Nobody has earned XP this week yet", ur: "Is hafte abhi kisi ne XP nahi kamaya" })} body={p({ en: "Be the first on this week's league!", ur: "Is hafte ki league mein pehle aap banein!" })} action={<Link href="/learn" className="btn btn-primary">{p({ en: "Start a lesson", ur: "Lesson shuru karein" })}</Link>} />
        ) : (
          <ol className="divide-y divide-line" data-testid="league-list">
            {(me && me.rank > 20 ? [...top, me] : top).map((r) => {
              const tr = tierFor(r.xp);
              return (
                <li
                  key={`${r.rank}-${r.name}-${r.isMe}`}
                  className={`flex items-center gap-3 rounded-xl px-2 py-2.5 ${r.isMe ? "bg-gold-50 ring-2 ring-gold-200" : ""}`}
                  data-me={r.isMe || undefined}
                >
                  <span className="w-9 shrink-0 text-center font-display text-lg font-extrabold text-muted">{MEDAL[r.rank - 1] ?? `#${r.rank}`}</span>
                  <Avatar config={r.isMe ? profile?.preferences?.avatar : (r.avatar ?? undefined)} size={36} label={r.isMe ? p({ en: "Your avatar", ur: "Aap ka avatar" }) : r.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {r.name} {r.isMe && <span className="text-xs font-bold text-gold-700">({p({ en: "you", ur: "aap" })})</span>}
                    </span>
                    <span className="text-xs text-muted">
                      {tr.emoji} {tr.name} · {r.lessons} {p({ en: "lessons", ur: "lessons" })}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-extrabold text-gold-700">
                    <Zap className="h-4 w-4" aria-hidden /> {r.xp}
                  </span>
                  {r.rank === 1 && <Crown className="h-4 w-4 shrink-0 text-gold-500" aria-label="Leader" />}
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-4 text-xs text-muted">{p({ en: "Only first names and last initials are shown.", ur: "Sirf pehla naam aur aakhri naam ka pehla harf dikhaya jata hai." })}</p>
      </section>
    </div>
  );
}
