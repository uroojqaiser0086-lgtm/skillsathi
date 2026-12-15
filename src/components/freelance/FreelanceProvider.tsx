"use client";
// Freelancing Lab state shared by every page: profile, gigs, saved jobs, proposals and XP,
// plus what Sathi should know about the current page and small toast messages.
// One provider keeps the four features connected: the profile and portfolio built on the
// profile page are the ones attached to proposals; published gigs show on the dashboard.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Bi } from "@content/freelance";
import * as svc from "@/services/freelanceService";
import type { FlGig, FlGigRecord, FlProfile, FlProposalInput } from "@/lib/freelance/model";
import type { FlMentorPage, FlProposalRecord, GigRequest } from "@/lib/freelance/api";
import { useApp } from "../AppProvider";

export type SathiContext = { page: FlMentorPage; jobSlug?: string; gig?: FlGig; proposal?: FlProposalInput; profile?: FlProfile; proposalId?: string };
export type Toast = { id: number; kind: "success" | "error" | "xp" | "info"; text: string };

type Ctx = {
  state: svc.FlState | null;
  error: string | null;
  reload: () => Promise<void>;
  saveProfile: (p: FlProfile) => ReturnType<typeof svc.saveProfile>;
  gigAction: (req: GigRequest) => ReturnType<typeof svc.gigAction>;
  toggleSaved: (slug: string) => Promise<void>;
  isSaved: (slug: string) => boolean;
  submitProposal: (requestId: string, proposal: FlProposalInput) => ReturnType<typeof svc.submitProposal>;
  withdraw: (id: string) => ReturnType<typeof svc.withdrawProposal>;
  proposalFor: (slug: string) => FlProposalRecord | undefined;
  now: number;
  sathi: SathiContext;
  setSathi: (c: SathiContext) => void;
  sathiOpen: boolean;
  openSathi: (prefill?: string) => void;
  closeSathi: () => void;
  sathiPrefill: string;
  toasts: Toast[];
  toast: (kind: Toast["kind"], text: string) => void;
};

const C = createContext<Ctx | null>(null);

export function FreelanceProvider({ children }: { children: ReactNode }) {
  const { user, refresh, p } = useApp();
  const [state, setState] = useState<svc.FlState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sathi, setSathi] = useState<SathiContext>({ page: "dashboard" });
  const [sathiOpen, setSathiOpen] = useState(false);
  const [sathiPrefill, setPrefill] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const tid = useRef(0);

  const toast = useCallback((kind: Toast["kind"], text: string) => {
    const id = ++tid.current;
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const reload = useCallback(async () => {
    try {
      setState(await svc.loadState());
      setError(null);
    } catch (e) {
      // Never show a raw database error: log it, and show a plain message.
      console.error("[freelance] could not load the lab", e);
      setError(p({ en: "We couldn't load your Freelancing Lab. Check your internet and try again. If it keeps happening, sign out and sign back in.", ur: "Aap ki Freelancing Lab load nahi ho saki. Internet check karke dobara koshish karein. Agar baar baar ho to sign out karke dobara sign in karein." }));
    }
  }, [p]);

  useEffect(() => {
    if (user) reload();
  }, [user, reload]);

  // Client replies appear at their reveal time: tick while any reply is pending.
  const pending = state?.proposals.some((x) => x.status === "submitted" && new Date(x.revealAt).getTime() > now) ?? false;
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [pending]);

  const xpToast = useCallback(
    (xp: number, what: Bi) => {
      if (xp > 0) {
        toast("xp", `+${xp} XP · ${p(what)}`);
        refresh();
      }
    },
    [toast, refresh, p],
  );

  const saveProfile = useCallback<Ctx["saveProfile"]>(
    async (profile) => {
      const r = await svc.saveProfile(profile);
      if (r.ok) {
        setState((s) => (s ? { ...s, profile: r.profile, completeness: r.completeness } : s));
        xpToast(r.xpAwarded, { en: "Profile complete", ur: "Profile mukammal" });
      }
      return r;
    },
    [xpToast],
  );

  const gigAction = useCallback<Ctx["gigAction"]>(
    async (req) => {
      const existing = state?.gigs.find((g) => g.id === req.id);
      const r = await svc.gigAction(req, existing);
      if (r.ok) {
        setState((s) => {
          if (!s) return s;
          let gigs = s.gigs.filter((g) => g.id !== (r.record?.id ?? req.id));
          if (req.action !== "delete" && r.record) gigs = [r.record, ...gigs];
          return { ...s, gigs };
        });
        xpToast(r.xpAwarded, { en: "Gig published", ur: "Gig publish ho gayi" });
      }
      return r;
    },
    [state, xpToast],
  );

  const isSaved = useCallback((slug: string) => !!state?.saved.some((x) => x.jobSlug === slug), [state]);
  const toggleSaved = useCallback(
    async (slug: string) => {
      const next = !isSaved(slug);
      setState((s) => (s ? { ...s, saved: next ? [{ jobSlug: slug, createdAt: new Date().toISOString() }, ...s.saved] : s.saved.filter((x) => x.jobSlug !== slug) } : s));
      const r = await svc.setSaved(slug, next);
      if (!r.ok) {
        toast("error", p(r.message));
        reload();
      } else toast("info", next ? p({ en: "Job saved", ur: "Job save ho gayi" }) : p({ en: "Removed from saved jobs", ur: "Saved jobs se hata di" }));
    },
    [isSaved, toast, reload, p],
  );

  const submitProposal = useCallback<Ctx["submitProposal"]>(
    async (requestId, proposal) => {
      const r = await svc.submitProposal(requestId, proposal, state?.profile ?? null);
      if (r.ok && "record" in r) {
        setState((s) => (s ? { ...s, proposals: [r.record, ...s.proposals.filter((x) => x.id !== r.record.id)] } : s));
        setNow(Date.now());
        xpToast(r.record.xpAwarded, { en: "Proposal submitted", ur: "Proposal bhej diya" });
      }
      return r;
    },
    [state, xpToast],
  );

  const withdraw = useCallback<Ctx["withdraw"]>(async (id) => {
    const r = await svc.withdrawProposal(id);
    if (r.ok) setState((s) => (s ? { ...s, proposals: s.proposals.map((x) => (x.id === id ? { ...x, status: "withdrawn" } : x)) } : s));
    return r;
  }, []);

  const proposalFor = useCallback((slug: string) => state?.proposals.find((x) => x.jobSlug === slug && x.status === "submitted"), [state]);

  const value = useMemo<Ctx>(
    () => ({
      state,
      error,
      reload,
      saveProfile,
      gigAction,
      toggleSaved,
      isSaved,
      submitProposal,
      withdraw,
      proposalFor,
      now,
      sathi,
      setSathi,
      sathiOpen,
      openSathi: (prefill = "") => {
        setPrefill(prefill);
        setSathiOpen(true);
      },
      closeSathi: () => setSathiOpen(false),
      sathiPrefill,
      toasts,
      toast,
    }),
    [state, error, reload, saveProfile, gigAction, toggleSaved, isSaved, submitProposal, withdraw, proposalFor, now, sathi, sathiOpen, sathiPrefill, toasts, toast],
  );
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useFreelance(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error("useFreelance must be used inside FreelanceProvider");
  return v;
}

/** Pages call this to tell Sathi what the learner is looking at. */
export function useSathiPage(c: SathiContext) {
  const { sathi, setSathi } = useFreelance();
  const prev = useRef(sathi);
  const key = JSON.stringify(c);
  useEffect(() => {
    setSathi(c);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // When a dialog that set its own context closes, give Sathi back the page's context.
  useEffect(() => () => setSathi(prev.current), []); // eslint-disable-line react-hooks/exhaustive-deps
}

export type { FlGigRecord, FlProposalRecord };
