"use client";
// Build and save your avatar. Locked items show how to earn them; once earned they stay unlocked
// (saved in preferences.avatarUnlocked) even if progress data changes later.
import { myUserId } from "@/lib/myUserId";
import { useEffect, useMemo, useState } from "react";
import { Check, Lock, RotateCcw } from "lucide-react";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { loadAllBest } from "@/services/portfolioService";
import { useApp } from "../AppProvider";
import { AVATAR_PARTS, Avatar, DEFAULT_AVATAR, earnedUnlocks, guessGender, sanitizeAvatar, suits, withGender, type AvatarConfig } from "../brand/Avatar";

function load(raw: unknown): AvatarConfig {
  const c = sanitizeAvatar(raw);
  return { ...c, gender: guessGender(c) };
}

export function AvatarBuilder() {
  const { p, profile, stats, savePreferences, appSettings } = useApp();
  const disabled = new Set(appSettings.avatarDisabled);
  const [cfg, setCfg] = useState<AvatarConfig>(() => load(profile?.preferences?.avatar));
  const [tab, setTab] = useState<(typeof AVATAR_PARTS)[number]["key"]>("skin");
  const [earned, setEarned] = useState<Set<string>>(new Set((profile?.preferences as { avatarUnlocked?: string[] } | undefined)?.avatarUnlocked ?? []));
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setCfg(load(profile?.preferences?.avatar)), [profile?.preferences?.avatar]);
  useEffect(() => {
    // work out which items are earned from real progress, and remember them for good
    (async () => {
      const best = await loadAllBest().catch(() => ({}) as Record<string, { id: string; passed: boolean }>);
      const capstones = Object.values(best).filter((b) => /capstone/.test(b.id) && b.passed).length;
      const weeklies = Object.values(best).filter((b) => b.id.startsWith("wk-") && b.passed).length;
      let certificates = 0;
      if (isSupabaseMode) {
        const { count } = await browserSupabase().from("certificates").select("id", { count: "exact", head: true }).eq("user_id", await myUserId());
        certificates = count ?? 0;
      }
      const now = earnedUnlocks({ capstones, certificates, longestStreak: stats?.longestStreak ?? 0, totalXp: stats?.totalXp ?? 0, weeklies });
      setEarned((prev) => {
        const all = new Set([...prev, ...now]);
        if (all.size > prev.size) void savePreferences({ avatarUnlocked: [...all] }).catch(() => {});
        return all;
      });
    })();
  }, [stats?.longestStreak, stats?.totalXp]); // eslint-disable-line react-hooks/exhaustive-deps

  const part = useMemo(() => AVATAR_PARTS.find((x) => x.key === tab)!, [tab]);
  async function save() {
    setBusy(true);
    await savePreferences({ avatar: cfg as unknown as Record<string, string> }).catch(() => setMsg(p({ en: "Couldn't save. Try again.", ur: "Save nahi hua. Dobara koshish karein." })));
    setBusy(false);
    setMsg(p({ en: "Avatar saved.", ur: "Avatar save ho gaya." }));
  }

  return (
    <div className="grid gap-6 md:grid-cols-[200px_1fr]" data-testid="avatar-builder">
      <div className="flex flex-col items-center gap-3">
        <Avatar builder config={cfg} size={180} label={p({ en: "Avatar preview", ur: "Avatar preview" })} />
        <div className="flex gap-2">
          <button className="btn btn-primary btn-sm" onClick={save} disabled={busy || !cfg.gender} data-testid="avatar-save">{p({ en: "Save avatar", ur: "Avatar save karein" })}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setCfg(DEFAULT_AVATAR)} aria-label={p({ en: "Reset avatar", ur: "Avatar reset" })}><RotateCcw className="h-4 w-4" aria-hidden /></button>
        </div>
        {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
      </div>
      <div>
        <fieldset className="mb-4 rounded-2xl border-2 border-line p-3" data-testid="avatar-gender">
          <legend className="px-1 text-sm font-bold">{p({ en: "1. Choose gender", ur: "1. Gender chunein" })}</legend>
          <div className="grid grid-cols-2 gap-2 sm:max-w-xs">
            {(["female", "male"] as const).map((g) => (
              <button key={g} type="button" aria-pressed={cfg.gender === g} onClick={() => setCfg(withGender(cfg, g))} className={`focus-ring flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 px-2 py-1.5 text-sm font-bold ${cfg.gender === g ? "border-jade-500 bg-jade-50" : "border-line hover:border-jade-200"}`} data-testid={`avatar-${g}`}>
                <Avatar builder config={withGender(cfg, g)} size={40} label="" /> {g === "female" ? p({ en: "Female", ur: "Larki" }) : p({ en: "Male", ur: "Larka" })}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">{cfg.gender ? p({ en: "This stays the same whatever hair, outfit or accessory you pick.", ur: "Baal, libaas ya accessory kuch bhi chunein, yeh nahi badlega." }) : p({ en: "Pick this first, then style your avatar.", ur: "Pehle yeh chunein, phir avatar sajayein." })}</p>
        </fieldset>
        <div className={cfg.gender ? "" : "pointer-events-none opacity-40"} aria-disabled={!cfg.gender} inert={!cfg.gender}>
        <p className="mb-2 px-1 text-sm font-bold">{p({ en: "2. Style it", ur: "2. Sajayein" })}</p>
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {AVATAR_PARTS.map((x) => (
            <button key={x.key} role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)} className={`rounded-full px-3 py-1 text-sm font-bold ${tab === x.key ? "bg-jade-600 text-white" : "bg-sand text-ink hover:bg-line"}`}>{p(x.label)}</button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {part.options.filter((o) => suits(part.key, o.id, cfg.gender)).filter((o) => !disabled.has(`${String(part.key)}:${o.id}`) || cfg[part.key] === o.id).map((o) => {
            const locked = o.unlock && !earned.has(o.unlock.key);
            const on = (cfg as Record<string, string>)[part.key] === o.id;
            return (
              <button key={o.id} type="button" disabled={locked} aria-pressed={on} onClick={() => setCfg({ ...cfg, [part.key]: o.id })} title={locked ? p(o.unlock!.label) : p(o.label)} className={`relative flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-xs font-semibold ${on ? "border-jade-500 bg-jade-50" : "border-line hover:border-jade-200"} ${locked ? "opacity-50" : ""}`}>
                <Avatar builder config={{ ...cfg, [part.key]: o.id }} size={52} label="" />
                <span className="text-center leading-tight">{p(o.label)}</span>
                {locked && <Lock className="absolute right-1.5 top-1.5 h-3.5 w-3.5" aria-label={p(o.unlock!.label)} />}
                {on && <Check className="absolute left-1.5 top-1.5 h-3.5 w-3.5 text-jade-600" aria-hidden />}
              </button>
            );
          })}
        </div>
        {part.colors && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">{p({ en: "Colour", ur: "Rang" })}</span>
            {part.colors.map((c) => {
              const key = part.key === "hair" ? "hairColor" : "outfitColor";
              return <button key={c} onClick={() => setCfg({ ...cfg, [key]: c })} aria-label={c} aria-pressed={cfg[key] === c} className={`h-8 w-8 rounded-full ring-2 ${cfg[key] === c ? "ring-ink" : "ring-transparent"}`} style={{ background: c }} />;
            })}
          </div>
        )}
        {part.options.some((o) => o.unlock) && <p className="mt-3 text-xs text-muted">{p({ en: "Locked items unlock through real achievements and stay yours once earned.", ur: "Band items asal kamyabiyon se khulte hain aur ek baar mil kar aap ke rehte hain." })}</p>}
        </div>
      </div>
    </div>
  );
}
