// Appearance: the SkillSathi palette in light or dark mode (html.dark). The extra decorative
// themes were removed (17 Dec); any saved theme falls back to "original", so older saved
// preferences still load safely. The choice is saved on the profile and
// mirrored in localStorage so the page paints in the right colours before React loads.
import type { Bi } from "./types";

export type ThemeId = "original" | "pastel" | "minimal" | "vibrant" | "bollywood" | "academy";
export type Mode = "light" | "dark" | "system";

/** The one supported theme. ThemeId keeps the old names so saved preferences still parse. */
export const SUPPORTED_THEME: ThemeId = "original";
export const THEMES: { id: ThemeId; name: Bi; blurb: Bi; swatch: string[] }[] = [
  { id: "original", name: { en: "SkillSathi", ur: "SkillSathi" }, blurb: { en: "Sunlit yellow, Sathi teal, white cards and gold.", ur: "Dhoop jaisa peela, Sathi teal, safed cards aur sona." }, swatch: ["#13897C", "#FFEDB8", "#FFFFFF", "#C9C1F4", "#E8AE2E"] },
];
/** Any saved theme (including removed ones) maps to the supported theme. */
export const normaliseTheme = (_t?: string | null): ThemeId => SUPPORTED_THEME;

export const MODES: { id: Mode; name: Bi }[] = [
  { id: "light", name: { en: "Light", ur: "Roshan" } },
  { id: "dark", name: { en: "Dark", ur: "Andhera" } },
  { id: "system", name: { en: "System", ur: "System" } },
];

const KEY = "ss-appearance";
export type Appearance = { theme: ThemeId; mode: Mode };
export const DEFAULT_APPEARANCE: Appearance = { theme: "original", mode: "system" };

export function readLocalAppearance(): Appearance {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Appearance> | null;
    return { theme: normaliseTheme(a?.theme), mode: a?.mode === "light" || a?.mode === "dark" ? a.mode : "system" };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

/** Applies a theme and mode to <html> right away and remembers it in this browser. */
export function applyAppearance(a: Appearance, persist = true) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = normaliseTheme(a.theme);
  const dark = a.mode === "dark" || (a.mode === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", Boolean(dark));
  root.style.colorScheme = dark ? "dark" : "light";
  if (!persist) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...a, theme: normaliseTheme(a.theme) }));
  } catch {}
}

/** Inline script for <head>: paints the saved theme before the page renders (no bright flash). */
export const APPEARANCE_BOOT = `(function(){try{var a=JSON.parse(localStorage.getItem("${KEY}")||"null")||{};var t="original";var m=a.mode||"system";var d=m==="dark"||(m==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.dataset.theme=t;if(d){r.classList.add("dark");r.style.colorScheme="dark";}}catch(e){}})();`;
