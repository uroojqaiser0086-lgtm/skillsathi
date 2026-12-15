// Visual themes and light/dark mode. Each theme is a set of CSS variables in globals.css
// (html[data-theme="..."]); light/dark is html.dark. The choice is saved on the profile and
// mirrored in localStorage so the page paints in the right colours before React loads.
import type { Bi } from "./types";

export type ThemeId = "original" | "pastel" | "minimal" | "vibrant" | "bollywood" | "academy";
export type Mode = "light" | "dark" | "system";

export const THEMES: { id: ThemeId; name: Bi; blurb: Bi; swatch: string[] }[] = [
  { id: "original", name: { en: "Original SkillSathi", ur: "Original SkillSathi" }, blurb: { en: "Sunlit yellow, Sathi teal, white cards and gold.", ur: "Dhoop jaisa peela, Sathi teal, safed cards aur sona." }, swatch: ["#13897C", "#FFEDB8", "#FFFFFF", "#C9C1F4", "#E8AE2E"] },
  { id: "pastel", name: { en: "Pastel", ur: "Pastel" }, blurb: { en: "Soft lavender, pink, mint and cream.", ur: "Halka lavender, gulabi, mint aur cream." }, swatch: ["#6D5FC0", "#FBF8FF", "#E3DCF2", "#F9D5E5", "#F0A7B8"] },
  { id: "minimal", name: { en: "Minimalist", ur: "Minimalist" }, blurb: { en: "Clean neutrals and fewer decorations.", ur: "Saaf neutral rang aur kam sajawat." }, swatch: ["#2F3B3D", "#FFFFFF", "#F3F4F4", "#E3E6E6", "#B9A26A"] },
  { id: "vibrant", name: { en: "Vibrant", ur: "Vibrant" }, blurb: { en: "Bold magenta and sunshine yellow, rounded buttons.", ur: "Tez magenta aur dhoop jaisa peela, gol buttons." }, swatch: ["#C2255C", "#FFFAF3", "#FDEEDD", "#F9C6D8", "#FFB703"] },
  { id: "bollywood", name: { en: "Bollywood-inspired", ur: "Bollywood andaaz" }, blurb: { en: "Rich maroon and magenta with golden cinema accents.", ur: "Gehra maroon aur magenta, sunehri cinema jhalak." }, swatch: ["#A4133C", "#FFF7EC", "#FBE8CF", "#F4C1CF", "#F2A20C"] },
  { id: "academy", name: { en: "Magical Academy", ur: "Jadui Academy" }, blurb: { en: "Deep indigo and gold on parchment, serif headings.", ur: "Gehra indigo aur sona parchment par, serif headings." }, swatch: ["#3B2F7A", "#F7F4EC", "#ECE5D2", "#DCD6F0", "#C9A227"] },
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
export function applyAppearance(a: Appearance, persist = true) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = a.theme;
  const dark = a.mode === "dark" || (a.mode === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", Boolean(dark));
  root.style.colorScheme = dark ? "dark" : "light";
  if (!persist) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(a));
  } catch {}
}

/** Inline script for <head>: paints the saved theme before the page renders (no bright flash). */
export const APPEARANCE_BOOT = `(function(){try{var a=JSON.parse(localStorage.getItem("${KEY}")||"null")||{};var t=a.theme||"original";var m=a.mode||"system";var d=m==="dark"||(m==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.dataset.theme=t;if(d){r.classList.add("dark");r.style.colorScheme="dark";}}catch(e){}})();`;
