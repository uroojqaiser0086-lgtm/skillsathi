"use client";
// "Ask Sathi — Your AI Learning Companion": a side panel (desktop) / bottom sheet (mobile) that any
// page can open. Answers in English or Roman Urdu and links only to real lessons and pages.
// Lessons and labs stay usable without AI; this uses the learner's monthly Sathi allowance.
import { AiText } from "../AiText";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Loader2, Send, X } from "lucide-react";
import type { Bi } from "@/lib/types";
import { isSupabaseMode } from "@/lib/mode";
import { newRequestId } from "@/services/freelanceService";
import { useApp } from "../AppProvider";
import { Sathi } from "../brand/Sathi";
import { SATHI_EVENT } from "../nav/sathiBus";

type Link_ = { kind: "lesson" | "page"; href: string; label: Bi };
type Msg = { role: "you" | "sathi"; text: string; links?: Link_[]; error?: boolean };

export const SATHI_PROMPTS: Bi[] = [
  { en: "What should I learn next?", ur: "Mujhe aage kya seekhna chahiye?" },
  { en: "Explain a pivot table.", ur: "Pivot table samjhao." },
  { en: "How do I write a good freelance proposal?", ur: "Achha freelance proposal kaise likhun?" },
  { en: "Help me understand marketing analytics.", ur: "Marketing analytics samajhne mein madad karo." },
  { en: "How can I improve my design?", ur: "Apna design behtar kaise karun?" },
  { en: "Explain this in Roman Urdu.", ur: "Yeh Roman Urdu mein samjhao." },
  { en: "Give me a learning plan.", ur: "Mujhe learning plan do." },
];

export function SathiPanel() {
  const { p, lang } = useApp();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      setOpen(true);
      const question = (e as CustomEvent<{ question?: string }>).detail?.question;
      if (question) void ask(question);
      else setTimeout(() => input.current?.focus(), 50);
    };
    window.addEventListener(SATHI_EVENT, on);
    return () => window.removeEventListener(SATHI_EVENT, on);
  });
  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollIntoView, and React must not get it back as a cleanup.
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    setQ("");
    const history = msgs.filter((m) => !m.error).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "you", text: question }]);
    if (!isSupabaseMode) {
      setMsgs((m) => [...m, { role: "sathi", text: p({ en: "Ask Sathi needs a signed-in account (not demo mode). You can still open any lesson from your course page.", ur: "Ask Sathi ke liye sign in zaroori hai (demo mode nahi). Course page se koi bhi lesson khol sakte hain." }), error: true }]);
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/sathi/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, history, lang, requestId: newRequestId() }) });
      const j = (await r.json()) as { ok: boolean; reply?: string; links?: Link_[]; message?: Bi };
      setMsgs((m) => [...m, j.ok ? { role: "sathi", text: j.reply ?? "", links: j.links } : { role: "sathi", text: p(j.message ?? { en: "Sathi couldn't answer.", ur: "Sathi jawab nahi de saka." }), error: true }]);
    } catch {
      setMsgs((m) => [...m, { role: "sathi", text: p({ en: "Couldn't reach Sathi. Check your internet.", ur: "Sathi tak rabta nahi hua. Internet check karein." }), error: true }]);
    }
    setBusy(false);
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={p({ en: "Ask Sathi", ur: "Sathi se poochein" })} data-testid="sathi-panel">
      <button className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} aria-label={p({ en: "Close", ur: "Band karein" })} />
      <section className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[440px] sm:rounded-none sm:rounded-l-3xl">
        <header className="flex items-center gap-3 border-b border-line px-5 py-3">
          <Sathi pose="explain" size={44} />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-extrabold leading-tight">{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</h2>
            <p className="text-xs text-muted">{p({ en: "Your AI learning companion · English or Roman Urdu", ur: "Aap ka AI learning saathi · English ya Roman Urdu" })}</p>
          </div>
          <button onClick={() => setOpen(false)} className="focus-ring rounded-lg p-2 hover:bg-sand" aria-label={p({ en: "Close", ur: "Band karein" })}><X className="h-5 w-5" aria-hidden /></button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
          {msgs.length === 0 && (
            <div>
              <p className="text-sm text-muted">{p({ en: "Ask about any concept, a mistake, or what to do next. Try one:", ur: "Koi concept, ghalti ya agla qadam poochein. Yeh try karein:" })}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SATHI_PROMPTS.map((s) => (
                  <button key={s.en} onClick={() => ask(p(s))} className="focus-ring rounded-full border border-line bg-cream px-3 py-1.5 text-left text-sm font-semibold hover:border-iris-500 hover:bg-iris-50">{p(s)}</button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "you" ? "flex justify-end" : "flex gap-2"}>
              {m.role === "sathi" && <Sathi pose={m.error ? "support" : "explain"} size={30} title="" aria-hidden className="mt-1 shrink-0" />}
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${m.role === "you" ? "bg-jade-600 text-white" : m.error ? "bg-coral-50 text-coral-700" : "bg-iris-50 text-ink"}`} data-testid={m.role === "sathi" && !m.error ? "sathi-reply" : undefined}>
                {m.role === "you" ? m.text : <AiText text={m.text} />}
                {m.links && m.links.length > 0 && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    {m.links.map((l) => (
                      <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-sm font-bold text-jade-700 ring-1 ring-line hover:ring-jade-300">
                        {l.kind === "lesson" ? <BookOpen className="h-4 w-4" aria-hidden /> : <ArrowRight className="h-4 w-4" aria-hidden />} {p(l.label)}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <p className="flex items-center gap-2 text-sm text-muted"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {p({ en: "Sathi is thinking…", ur: "Sathi soch raha hai…" })}</p>}
          <div ref={end} />
        </div>

        <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); void ask(q); }}>
          <div className="flex items-end gap-2">
            <textarea ref={input} rows={2} maxLength={600} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void ask(q); } }} className="input min-h-[44px] flex-1 resize-none" placeholder={p({ en: "Ask Sathi anything about your courses…", ur: "Apne courses ke baare mein kuch bhi poochein…" })} aria-label={p({ en: "Your question", ur: "Aap ka sawal" })} data-testid="sathi-input" />
            <button type="submit" disabled={busy || !q.trim()} className="btn btn-primary px-3" aria-label={p({ en: "Send", ur: "Bhejein" })}><Send className="h-4 w-4" aria-hidden /></button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted">{p({ en: "Uses your monthly Sathi questions. Sathi can make mistakes; your lessons are the reference.", ur: "Mahana Sathi sawal use hote hain. Sathi ghalti kar sakta hai; lessons asal hawala hain." })}</p>
        </form>
      </section>
    </div>
  );
}
