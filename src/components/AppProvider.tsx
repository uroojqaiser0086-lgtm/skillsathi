"use client";
// App-wide state: language, signed-in user, profile, stats, lesson progress and usage.
import type { AchievementText, CourseResources } from "@/lib/adminConfig";
import type { LabOverrides } from "@/lib/labOverrides";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LEARN_BASE, mergeLearn, setLearnCatalog, type LessonRow, type ModuleRow } from "@content/learn";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { translate, pick, type DictKey } from "@/lib/i18n";
import type { AuthUser, Bi, Lang, LessonProgress, Preferences, Profile, Stats, Usage } from "@/lib/types";
import { applyAppearance, readLocalAppearance, type Appearance } from "@/lib/themes";
import * as authService from "@/services/authService";
import * as progressService from "@/services/progressService";
import * as usageService from "@/services/usageService";

type AppState = {
  ready: boolean;
  user: AuthUser | null;
  profile: Profile | null;
  stats: Stats | null;
  progress: Record<string, LessonProgress>;
  usage: Usage | null;
  loadError: string | null;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: DictKey) => string;
  p: (b: Bi | null | undefined) => string;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  appearance: Appearance;
  setAppearance: (a: Partial<Appearance>) => void;
  /** merge-save profile preferences (avatar, personalised flag, ...) */
  savePreferences: (patch: Partial<Preferences>) => Promise<void>;
  /** admin unlocks everything (only when the admin turned preview on) */
  adminPreview: boolean;
  setAdminPreview: (on: boolean) => void;
  /** public app settings from the admin console */
  appSettings: AppSettings;
  /** bumps when admin-edited Learn content has been merged in (re-render readers of @content/learn) */
  learnVersion: number;
  learnReady: boolean;
};

export type AppSettings = { sequentialLessons: Record<string, boolean>; defaultTheme: string; askSathi: boolean; lessonPrereqs: Record<string, string[]>; features: Record<string, boolean>; avatarDisabled: string[]; labOverrides: LabOverrides; courseResources: CourseResources; achievementText: AchievementText };
const DEFAULT_SETTINGS: AppSettings = { sequentialLessons: {}, defaultTheme: "original", askSathi: true, lessonPrereqs: {}, features: {}, avatarDisabled: [], labOverrides: {}, courseResources: {}, achievementText: {} };

const Ctx = createContext<AppState | null>(null);
const LANG_KEY = "skillsathi-lang";

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [progress, setProgress] = useState<Record<string, LessonProgress>>({});
  const [usage, setUsage] = useState<Usage | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lang, setLangState] = useState<Lang>("en");
  const [appearance, setAppearanceState] = useState<Appearance>({ theme: "original", mode: "system" });
  // Admins preview by default; ss_admin_preview=0 means they chose the learner experience.
  const [previewCookie, setPreviewCookie] = useState(true);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const loading = useRef<Promise<void> | null>(null);

  const refresh = useCallback(async () => {
    if (loading.current) return loading.current;
    loading.current = (async () => {
      try {
        const u = await authService.getUser();
        setUser(u);
        if (!u) {
          forgetBoot();
          setProfile(null);
          setStats(null);
          setProgress({});
          setUsage(null);
          return;
        }
        // everything in parallel (the admin-console settings too)
        const [pr, st, pg, us, settingsRows] = await Promise.all([
          authService.getProfile(),
          progressService.getStats(),
          progressService.getLessonProgress(),
          usageService.getUsage(),
          isSupabaseMode ? browserSupabase().from("app_settings").select("key, value").then((r) => r.data) : Promise.resolve(null),
        ]);
        setProfile(pr);
        setStats(st);
        setProgress(pg);
        setUsage(us);
        setLoadError(null);
        // Admin-console settings (read-only for learners).
        let defaultTheme = "original";
        let settings: AppSettings | null = null;
        if (isSupabaseMode) {
          const rows = settingsRows;
          const m = new Map((rows ?? []).map((r) => [r.key as string, r.value as unknown]));
          defaultTheme = typeof m.get("default_theme") === "string" ? (m.get("default_theme") as string) : "original";
          settings = {
            sequentialLessons: (m.get("sequential_lessons") as Record<string, boolean>) ?? {},
            defaultTheme,
            askSathi: m.get("ask_sathi_enabled") !== false,
            lessonPrereqs: (m.get("lesson_prereqs") as Record<string, string[]>) ?? {},
            features: (m.get("features") as Record<string, boolean>) ?? {},
            avatarDisabled: (m.get("avatar_disabled") as string[]) ?? [],
            labOverrides: (m.get("lab_overrides") as LabOverrides) ?? {},
            courseResources: (m.get("course_resources") as CourseResources) ?? {},
            achievementText: (m.get("achievement_text") as AchievementText) ?? {},
          };
          setAppSettings(settings);
        }
        saveBoot({ user: u, profile: pr, stats: st, progress: pg, usage: us, appSettings: settings });
        let hasLocal = false;
        try {
          hasLocal = Boolean(localStorage.getItem("ss-appearance"));
        } catch {}
        // The profile's saved appearance wins over this browser's copy (cross-device consistency);
        // with neither, the admin's default theme applies.
        // Only light/dark is a choice now; a saved decorative theme falls back to the SkillSathi palette.
        void hasLocal;
        if (pr?.preferences?.mode) {
          const a = { ...readLocalAppearance(), mode: pr.preferences.mode };
          setAppearanceState(a);
          applyAppearance(a);
        }
        if (pr?.preferredLanguage) {
          setLangState(pr.preferredLanguage);
          try {
            localStorage.setItem(LANG_KEY, pr.preferredLanguage);
          } catch {}
        }
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : String(e));
      } finally {
        setReady(true);
        loading.current = null;
      }
    })();
    return loading.current;
  }, []);

  // Once per browser: old lab passes made of random letters are looked at again (server decides).
  const uid = user?.id;
  useEffect(() => {
    if (!isSupabaseMode || !uid) return;
    const key = `ss-recheck-1:${uid}`;
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      return;
    }
    fetch("/api/progress/recheck", { method: "POST" })
      .then((r) => r.json())
      .then((j: { ok?: boolean; changed?: number }) => {
        if (!j.ok) return;
        localStorage.setItem(key, "1");
        if (j.changed) window.dispatchEvent(new Event("ss-progress-changed"));
      })
      .catch(() => {});
  }, [uid]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "en" || saved === "ur") setLangState(saved);
    } catch {}
    const a = readLocalAppearance();
    setAppearanceState(a);
    applyAppearance(a, false);
    setPreviewCookie(!/(?:^|; )ss_admin_preview=0/.test(document.cookie));
    // follow the system setting live when the learner chose "System"
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onSys = () => applyAppearance(readLocalAppearance(), false);
    mq?.addEventListener?.("change", onSys);
    // Show the page straight away with what this tab loaded last time, then refresh it in the background.
    const boot = readBoot();
    if (boot?.user) {
      setUser(boot.user);
      setProfile(boot.profile);
      setStats(boot.stats);
      setProgress(boot.progress ?? {});
      setUsage(boot.usage);
      if (boot.appSettings) setAppSettings(boot.appSettings);
      setReady(true);
    }
    refresh();
    if (!isSupabaseMode) return;
    const { data } = browserSupabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") refresh();
    });
    return () => {
      data.subscription.unsubscribe();
      mq?.removeEventListener?.("change", onSys);
    };
  }, [refresh]);

  const savePreferences = useCallback(
    async (patch: Partial<Preferences>) => {
      if (!user) return;
      const cur = (await authService.getProfile())?.preferences ?? {};
      const next = await authService.updateProfile({ preferences: { ...cur, ...patch } });
      setProfile(next);
    },
    [user],
  );

  const setAppearance = useCallback(
    (patch: Partial<Appearance>) => {
      setAppearanceState((prev) => {
        const a = { ...prev, ...patch };
        applyAppearance(a);
        return a;
      });
      void savePreferences(patch).catch(() => {});
    },
    [savePreferences],
  );

  const setAdminPreview = useCallback((on: boolean) => {
    // The cookie is only a request: every server route re-checks profiles.is_admin before honouring it.
    document.cookie = `ss_admin_preview=${on ? 1 : 0}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setPreviewCookie(on);
  }, []);
  const adminPreview = Boolean(profile?.isAdmin && previewCookie);

  // Learn catalogue: code lessons + admin edits (published; drafts too for admins in preview).
  const [learnVersion, setLearnVersion] = useState(0);
  const [learnReady, setLearnReady] = useState(!isSupabaseMode);
  useEffect(() => {
    if (!isSupabaseMode) return;
    let live = true;
    (async () => {
      const sb = browserSupabase();
      const [m, l] = await Promise.all([
        sb.from("learn_modules").select("id, course_slug, title, blurb, sort, status"),
        sb.from("learn_lessons").select("id, course_slug, module_id, sort, status, data"),
      ]);
      if (!live) return;
      if (!m.error && !l.error && ((m.data ?? []).length || (l.data ?? []).length)) {
        setLearnCatalog(mergeLearn((m.data ?? []) as ModuleRow[], (l.data ?? []) as LessonRow[], adminPreview));
      } else {
        setLearnCatalog(LEARN_BASE);
      }
      setLearnVersion((v) => v + 1);
      setLearnReady(true);
    })().catch(() => setLearnReady(true));
    return () => {
      live = false;
    };
  }, [user?.id, adminPreview]);

  const setLang = useCallback(
    (l: Lang) => {
      setLangState(l);
      try {
        localStorage.setItem(LANG_KEY, l);
      } catch {}
      if (user) {
        authService
          .updateProfile({ preferredLanguage: l })
          .then(setProfile)
          .catch(() => {});
      }
    },
    [user],
  );

  const signOut = useCallback(async () => {
    forgetBoot();
    await authService.signOut();
    setUser(null);
    setProfile(null);
    setStats(null);
    setProgress({});
    setUsage(null);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "ur" ? "ur-Latn" : "en";
  }, [lang]);

  const value = useMemo<AppState>(
    () => ({
      ready,
      user,
      profile,
      stats,
      progress,
      usage,
      loadError,
      lang,
      setLang,
      t: (k) => translate(k, lang),
      p: (b) => pick(b, lang),
      refresh,
      signOut,
      appearance,
      setAppearance,
      savePreferences,
      adminPreview,
      setAdminPreview,
      appSettings,
      learnVersion,
      learnReady,
    }),
    [ready, user, profile, stats, progress, usage, loadError, lang, setLang, refresh, signOut, appearance, setAppearance, savePreferences, adminPreview, setAdminPreview, appSettings, learnVersion, learnReady],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}

// Last loaded session data for this browser tab (sessionStorage), so a page reload can show the
// real layout at once while fresh data loads. Cleared on sign-out or when no one is signed in.
const BOOT_KEY = "ss_boot_v1";
type Boot = { user: AuthUser | null; profile: Profile | null; stats: Stats | null; progress: Record<string, LessonProgress>; usage: Usage | null; appSettings: AppSettings | null };
function readBoot(): Boot | null {
  try {
    return JSON.parse(sessionStorage.getItem(BOOT_KEY) ?? "null") as Boot | null;
  } catch {
    return null;
  }
}
function saveBoot(b: Boot) {
  try {
    sessionStorage.setItem(BOOT_KEY, JSON.stringify(b));
  } catch {}
}
function forgetBoot() {
  try {
    sessionStorage.removeItem(BOOT_KEY);
  } catch {}
}
