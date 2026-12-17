"use client";
// "Ask Sathi — Your AI Learning Companion": a side panel (desktop) / bottom sheet (mobile) that any
// page can open. Answers in English or Roman Urdu and links only to real lessons and pages.
// Lessons and labs stay usable without AI; this uses the learner's monthly Sathi allowance.
import { AiText } from "../AiText";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Loader2, Send } from "lucide-react";
import type { Bi } from "@/lib/types";
import { isSupabaseMode } from "@/lib/mode";
import { newRequestId } from "@/services/freelanceService";
import { useApp } from "../AppProvider";
import { Sathi } from "../brand/Sathi";
import { PanelCloseButton, usePanelClose } from "./PanelFrame";
import { SATHI_EVENT, sathiBus } from "../nav/sathiBus";
import { skillFromPath, type SkillId } from "@/lib/sathi/skill";
import { usePathname } from "next/navigation";
import { SathiMascot } from "./SathiMascot";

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
/** Inside a course or lab, the suggestions are about that course. */
const COURSE_PROMPTS: Partial<Record<SkillId, Bi[]>> = {
  social: [
    { en: "Give me content ideas for a small café.", ur: "Chhote café ke liye content ideas do." },
    { en: "What makes a good caption?", ur: "Achha caption kaisa hota hai?" },
    { en: "Explain content pillars.", ur: "Content pillars samjhao." },
    { en: "Help me understand marketing analytics.", ur: "Marketing analytics samajhne mein madad karo." },
  ],
  excel: [
    { en: "Explain a pivot table.", ur: "Pivot table samjhao." },
    { en: "When do I use SUMIF?", ur: "SUMIF kab use karun?" },
    { en: "Why do I get a #REF! error?", ur: "#REF! error kyun aata hai?" },
    { en: "What do the $ signs in a formula do?", ur: "Formula mein $ ka kya kaam hai?" },
  ],
  design: [
    { en: "How can I improve my design?", ur: "Apna design behtar kaise karun?" },
    { en: "How do I pick colours that work together?", ur: "Saath chalne wale rang kaise chunun?" },
    { en: "What is visual hierarchy?", ur: "Visual hierarchy kya hai?" },
    { en: "Which fonts go well together?", ur: "Kaun se fonts saath achhe lagte hain?" },
  ],
  free: [
    { en: "How do I write a good freelance proposal?", ur: "Achha freelance proposal kaise likhun?" },
    { en: "How do I set my first price?", ur: "Apni pehli qeemat kaise rakhun?" },
    { en: "How do I spot a scam job?", ur: "Scam job kaise pehchanun?" },
    { en: "What goes in a good gig title?", ur: "Achhe gig title mein kya hota hai?" },
  ],
};

export function SathiPanel() {
  const { p, lang } = useApp();
  const prompts = COURSE_PROMPTS[skillFromPath(usePathname() ?? "") ?? "business"] ?? SATHI_PROMPTS;
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const box = useRef<HTMLElement>(null);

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
  usePanelClose(open, () => setOpen(false));
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      // keep keyboard focus inside the drawer while it is open
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),textarea,input")];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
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
    sathiBus.emit("think");
    try {
      const r = await fetch("/api/sathi/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, history, lang, path: window.location.pathname, requestId: newRequestId() }) });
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
      <button className="absolute inset-0 bg-[rgba(15,26,27,.35)] [animation:fadeIn_.25s_ease]" onClick={() => setOpen(false)} aria-label={p({ en: "Close", ur: "Band karein" })} />
      <section ref={box} className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-[22px] border-line bg-[#fffbee] shadow-2xl [animation:sheetUp_.35s_cubic-bezier(.2,.7,.2,1)] dark:bg-[#132223] sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[420px] sm:rounded-none sm:border-l sm:[animation:drawerIn_.35s_cubic-bezier(.2,.7,.2,1)]">
        <header className="flex items-center gap-3 border-b border-line px-5 py-3">
          <span className="h-14 w-14 shrink-0"><SathiMascot size={56} pose="explain" allow3D={false} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold leading-tight">{p({ en: "Ask Sathi", ur: "Sathi se poochein" })}</h2>
            <p className="text-xs text-muted">{p({ en: "Your AI learning companion · English or Roman Urdu", ur: "Aap ka AI learning saathi · English ya Roman Urdu" })}</p>
          </div>
          <PanelCloseButton onClose={() => setOpen(false)} />
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
          {msgs.length === 0 && (
            <div>
              <p className="text-sm text-muted">{p({ en: "Ask about any concept, a mistake, or what to do next. Try one:", ur: "Koi concept, ghalti ya agla qadam poochein. Yeh try karein:" })}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {prompts.map((s) => (
                  <button key={s.en} onClick={() => ask(p(s))} className="ss-chip focus-ring !min-h-[36px] !whitespace-normal !py-1.5 text-left !text-[13px] !font-semibold hover:!border-jade-500">{p(s)}</button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "you" ? "flex justify-end" : "flex gap-2 [animation:dropIn_.3s_cubic-bezier(.2,.7,.2,1)]"}>
              {m.role === "sathi" && <Sathi pose={m.error ? "support" : "explain"} size={30} title="" aria-hidden className="mt-1 shrink-0" />}
              <div className={`max-w-[88%] whitespace-pre-wrap px-4 py-2.5 text-[15px] leading-relaxed ${m.role === "you" ? "ss-msg-me" : m.error ? "rounded-[14px] bg-coral-50 text-coral-700" : "ss-msg-sathi"}`} data-testid={m.role === "sathi" && !m.error ? "sathi-reply" : undefined}>
                {m.role === "you" ? m.text : <AiText text={m.text} />}
                {m.links && m.links.length > 0 && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    {m.links.map((l) => (
                      <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-jade-50 px-2.5 py-1.5 text-sm font-bold text-jade-700 ring-1 ring-jade-100 hover:ring-jade-300">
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
            <button type="submit" disabled={busy || !q.trim()} className="btn btn-primary !px-3" aria-label={p({ en: "Send", ur: "Bhejein" })}><Send className="h-4 w-4" aria-hidden /></button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted">{p({ en: "Uses your monthly Sathi questions. Sathi can make mistakes; your lessons are the reference.", ur: "Mahana Sathi sawal use hote hain. Sathi ghalti kar sakta hai; lessons asal hawala hain." })}</p>
        </form>
      </section>
    </div>
  );
}
