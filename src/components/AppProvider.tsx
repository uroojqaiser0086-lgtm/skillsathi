"use client";
// App-wide state: language, signed-in user, profile, stats, lesson progress and usage.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { translate, pick, type DictKey } from "@/lib/i18n";
import type { AuthUser, Bi, Lang, LessonProgress, Profile, Stats, Usage } from "@/lib/types";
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
};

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
  const loading = useRef<Promise<void> | null>(null);

  const refresh = useCallback(async () => {
    if (loading.current) return loading.current;
    loading.current = (async () => {
      try {
        const u = await authService.getUser();
        setUser(u);
        if (!u) {
          setProfile(null);
          setStats(null);
          setProgress({});
          setUsage(null);
          return;
        }
        const [pr, st, pg, us] = await Promise.all([
          authService.getProfile(),
          progressService.getStats(),
          progressService.getLessonProgress(),
          usageService.getUsage(),
        ]);
        setProfile(pr);
        setStats(st);
        setProgress(pg);
        setUsage(us);
        setLoadError(null);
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

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "en" || saved === "ur") setLangState(saved);
    } catch {}
    refresh();
    if (!isSupabaseMode) return;
    const { data } = browserSupabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") refresh();
    });
    return () => data.subscription.unsubscribe();
  }, [refresh]);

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
    }),
    [ready, user, profile, stats, progress, usage, loadError, lang, setLang, refresh, signOut],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}
