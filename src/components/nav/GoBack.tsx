"use client";
// "Go Back": returns to the previous SkillSathi page when there is one in this tab, otherwise to a
// sensible parent page (never off-site). Practical work autosaves as drafts, so leaving is safe;
// pages with unsaved work can set window.ssUnsaved = true to ask first.
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useApp } from "../AppProvider";

const KEY = "ss-nav-stack";

/** Parent page for each area, used when there is no in-app history (e.g. opened from a link). */
export function parentOf(path: string): string {
  const rules: [RegExp, string][] = [
    [/^\/learn\/([^/]+)\/lab\/.+/, "/learn/$1/lab"],
    [/^\/learn\/([^/]+)\/(lessons|learn)\/.+/, "/learn/$1"],
    [/^\/learn\/[^/]+\/?.*/, "/learn"],
    [/^\/excel-lab\/.+/, "/excel-lab"],
    [/^\/design-lab\/.+/, "/design-lab"],
    [/^\/marketing-studio\/.+/, "/marketing-studio"],
    [/^\/freelance-practice\/.+/, "/freelance-practice"],
    [/^\/freelance\/.+/, "/freelance"],
    [/^\/projects\/.+/, "/projects"],
    [/^\/daily\/freelance/, "/freelance-practice"],
    [/^\/daily\/marketing/, "/marketing-studio"],
    [/^\/certificate\/.+/, "/profile"],
    [/^\/admin\/.+/, "/admin"],
  ];
  for (const [re, to] of rules) if (re.test(path)) return path.replace(re, to);
  return "/dashboard";
}

/** Records in-app page visits for this tab so Go Back knows whether a previous SkillSathi page exists. */
export function useNavStack() {
  const path = usePathname();
  useEffect(() => {
    if (!path) return;
    try {
      const st: string[] = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
      if (st[st.length - 1] !== path) {
        if (st[st.length - 2] === path) st.pop(); // browser back
        else st.push(path);
      }
      sessionStorage.setItem(KEY, JSON.stringify(st.slice(-50)));
    } catch {}
  }, [path]);
}

declare global {
  interface Window {
    ssUnsaved?: boolean;
  }
}

export function GoBack({ fallback }: { fallback?: string }) {
  const { p } = useApp();
  const router = useRouter();
  const path = usePathname() ?? "/";
  function back() {
    if (window.ssUnsaved && !window.confirm(p({ en: "You have unsaved work on this page. Leave anyway?", ur: "Is page par kaam save nahi hua. Phir bhi jayein?" }))) return;
    let hasPrev = false;
    try {
      const st: string[] = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
      hasPrev = st.length > 1 && st[st.length - 1] === path;
    } catch {}
    if (hasPrev) router.back();
    else router.push(fallback ?? parentOf(path));
  }
  return (
    <button type="button" onClick={back} className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[13.5px] font-bold text-ink hover:bg-sand" data-testid="go-back">
      <ArrowLeft className="h-4 w-4" aria-hidden /> <span className="ss-back-label hidden whitespace-nowrap 2xl:inline">{p({ en: "Go Back", ur: "Wapas jayein" })}</span>
      <span className="sr-only 2xl:hidden">{p({ en: "Go Back", ur: "Wapas jayein" })}</span>
    </button>
  );
}
