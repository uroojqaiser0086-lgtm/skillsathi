"use client";
import { Languages } from "lucide-react";
import { useApp } from "./AppProvider";

/** Switches the interface and feedback between English and Roman Urdu. */
export function LangToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, p } = useApp();
  return (
    <div role="group" aria-label={p({ en: "Language", ur: "Zubaan" })} className="inline-flex items-center gap-1 rounded-xl border-2 border-line bg-white p-1">
      {!compact && <Languages className="mx-1 h-4 w-4 text-muted" aria-hidden />}
      {(["en", "ur"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`focus-ring rounded-lg px-2.5 py-1 text-xs font-bold transition ${lang === l ? "bg-jade-600 text-white" : "text-muted hover:bg-sand"}`}
        >
          {l === "en" ? "English" : "Roman Urdu"}
        </button>
      ))}
    </div>
  );
}
