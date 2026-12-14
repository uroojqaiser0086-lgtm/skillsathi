// Visual themes and light/dark mode. Each theme is a set of CSS variables in globals.css
// (html[data-theme="..."]); light/dark is html.dark. The choice is saved on the profile and
// mirrored in localStorage so the page paints in the right colours before React loads.
import type { Bi } from "./types";

export type ThemeId = "original" | "pastel" | "minimal" | "vibrant" | "bollywood" | "academy";
export type Mode = "light" | "dark" | "system";

export const THEMES: { id: ThemeId; name: Bi; blurb: Bi; swatch: string[] }[] = [
  { id: "original", name: { en: "Original SkillSathi", ur: "Original SkillSathi" }, blurb: { en: "Deep teal, warm cream, sage and lavender.", ur: "Gehra teal, garam cream, sage aur lavender." }, swatch: ["#176B68", "#FAF8F3", "#CFE5D5", "#DED7F5", "#E7B75D"] },
  { id: "pastel", name: { en: "Pastel", ur: "Pastel" }, blurb: { en: "Soft lavender, pink, mint and cream.", ur: "Halka lavender, gulabi, mint aur cream." }, swatch: ["#7E6BC4", "#FFF9F6", "#F9D5E5", "#CDEFE3", "#F3C98B"] },
  { id: "minimal", name: { en: "Minimalist", ur: "Minimalist" }, blurb: { en: "Clean neutrals and fewer decorations.", ur: "Saaf neutral rang aur kam sajawat." }, swatch: ["#2B2F33", "#FBFBFA", "#E9ECEF", "#D7DBE0", "#C9A45C"] },
  { id: "vibrant", name: { en: "Vibrant", ur: "Vibrant" }, blurb: { en: "Energetic colours with clear hierarchy.", ur: "Josh bhare rang, wazeh tarteeb." }, swatch: ["#0E7AE6", "#F7F9FF", "#FFD23F", "#FF5D8F", "#2EC4B6"] },
  { id: "bollywood", name: { en: "Bollywood-inspired", ur: "Bollywood andaaz" }, blurb: { en: "Rich maroon and magenta with golden cinema accents.", ur: "Gehra maroon aur magenta, sunehri cinema jhalak." }, swatch: ["#9B1B4B", "#FFF7EE", "#F5C451", "#E85D9E", "#5B1A3A"] },
  { id: "academy", name: { en: "Magical Academy", ur: "Jadui Academy" }, blurb: { en: "Jewel tones on parchment, with a scholarly feel.", ur: "Parchment par jewel rang, ilmi mahol." }, swatch: ["#2E4A7D", "#F6EFDF", "#7A1F3D", "#C9A227", "#2F6B4F"] },
];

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
    return { theme: THEMES.some((t) => t.id === a?.theme) ? (a!.theme as ThemeId) : "original", mode: a?.mode === "light" || a?.mode === "dark" ? a.mode : "system" };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

/** Applies a theme and mode to <html> right away and remembers it in this browser. */
export function applyAppearance(a: Appearance) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = a.theme;
  const dark = a.mode === "dark" || (a.mode === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", Boolean(dark));
  root.style.colorScheme = dark ? "dark" : "light";
  try {
    localStorage.setItem(KEY, JSON.stringify(a));
  } catch {}
}

/** Inline script for <head>: paints the saved theme before the page renders (no bright flash). */
export const APPEARANCE_BOOT = `(function(){try{var a=JSON.parse(localStorage.getItem("${KEY}")||"null")||{};var t=a.theme||"original";var m=a.mode||"system";var d=m==="dark"||(m==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.dataset.theme=t;if(d){r.classList.add("dark");r.style.colorScheme="dark";}}catch(e){}})();`;
