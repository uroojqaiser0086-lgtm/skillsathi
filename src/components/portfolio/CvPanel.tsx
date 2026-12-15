"use client";
// My CV: upload (PDF or DOCX, max 5 MB), preview, download, replace, delete and an optional
// "show on public portfolio" toggle. Files are private by default and opened only through
// short-lived signed links. CV contents are never sent to the AI model.
import { useEffect, useRef, useState } from "react";
import { Download, Eye, EyeOff, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { isSupabaseMode } from "@/lib/mode";
import { browserSupabase } from "@/lib/supabase/client";
import { CV_MAX_BYTES, cvTypeFromName, type CvInfo } from "@/lib/cv/rules";
import type { Bi } from "@/lib/types";
import { useApp } from "../AppProvider";

type Res = { ok: boolean; message?: Bi; cv?: CvInfo | null; path?: string; token?: string };
const call = async (method: string, body?: unknown, qs = ""): Promise<Res> => {
  const r = await fetch(`/api/cv${qs}`, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  return (await r.json().catch(() => ({ ok: false }))) as Res;
};

export function CvPanel() {
  const { p } = useApp();
  const [cv, setCv] = useState<CvInfo | null | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = async () => setCv((await call("GET")).cv ?? null);
  useEffect(() => {
    if (isSupabaseMode) void load();
    else setCv(null);
  }, []);

  async function upload(file: File) {
    setMsg(null);
    const mime = cvTypeFromName(file.name);
    if (!mime || file.size > CV_MAX_BYTES || (file.type && file.type !== mime)) return setMsg(p({ en: "Only PDF or Word (.docx) files up to 5 MB.", ur: "Sirf PDF ya Word (.docx), 5 MB tak." }));
    setBusy("upload");
    try {
      const s = await call("POST", { action: "start", name: file.name, size: file.size, type: mime });
      if (!s.ok || !s.path || !s.token) throw new Error(s.message ? p(s.message) : "");
      const { error } = await browserSupabase().storage.from("cvs").uploadToSignedUrl(s.path, s.token, file, { contentType: mime, upsert: false });
      if (error) throw new Error("");
      const f = await call("POST", { action: "finish", path: s.path, name: file.name });
      if (!f.ok) throw new Error(f.message ? p(f.message) : "");
      await load();
      setMsg(p({ en: "CV uploaded. It's private unless you choose to show it.", ur: "CV upload ho gaya. Jab tak aap na chahein private hai." }));
    } catch (e) {
      setMsg((e as Error).message || p({ en: "Upload failed. Please try again.", ur: "Upload nahi hua. Dobara koshish karein." }));
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function toggleShare() {
    if (!cv) return;
    setBusy("share");
    const r = await call("PATCH", { shared: !cv.shared });
    setBusy(null);
    if (r.ok) setCv({ ...cv, shared: !cv.shared });
    else setMsg(r.message ? p(r.message) : null);
  }
  async function remove() {
    if (!window.confirm(p({ en: "Delete your CV? This can't be undone.", ur: "CV delete karein? Yeh wapas nahi hoga." }))) return;
    setBusy("delete");
    await call("DELETE");
    setBusy(null);
    setCv(null);
    setPreview(false);
    setMsg(p({ en: "CV deleted.", ur: "CV delete ho gaya." }));
  }
  async function download() {
    const r = await call("GET", undefined, "?download=1");
    if (r.cv?.url) window.location.href = r.cv.url;
  }

  return (
    <section className="card p-6" data-testid="cv-panel" aria-labelledby="cv-h">
      <h2 id="cv-h" className="flex items-center gap-2 text-xl font-extrabold"><FileText className="h-5 w-5 text-jade-600" aria-hidden /> {p({ en: "My CV", ur: "Mera CV" })}</h2>
      <p className="mt-1 text-sm text-muted">{p({ en: "PDF or Word (.docx), up to 5 MB. Private by default; SkillSathi's AI never reads it.", ur: "PDF ya Word (.docx), 5 MB tak. Shuru se private; SkillSathi ka AI ise kabhi nahi parhta." })}</p>
      {!isSupabaseMode && <p className="mt-3 rounded-xl bg-sand p-3 text-sm">{p({ en: "CV upload works when signed in to a real account (not in demo mode).", ur: "CV upload asal account mein chalta hai (demo mein nahi)." })}</p>}
      <input ref={input} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" id="cv-file" aria-label="Upload your CV (PDF or Word)" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} disabled={!isSupabaseMode || Boolean(busy)} data-testid="cv-input" />
      {cv === undefined ? (
        <div className="mt-4 h-12 animate-pulse rounded-xl bg-sand" />
      ) : cv ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-sand/70 p-3">
            <FileText className="h-8 w-8 text-jade-700" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{cv.fileName}</p>
              <p className="text-xs text-muted">{(cv.size / 1024).toFixed(0)} KB · {new Date(cv.uploadedAt).toLocaleDateString()}</p>
            </div>
            <span className={`rounded-lg px-2 py-1 text-xs font-bold ${cv.shared ? "bg-jade-100 text-jade-800" : "bg-slate-100 text-slate-600"}`}>{cv.shared ? p({ en: "On public portfolio", ur: "Public portfolio par" }) : p({ en: "Private", ur: "Private" })}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {cv.mime === "application/pdf" && <button className="btn btn-ghost btn-sm" onClick={() => setPreview(!preview)}><Eye className="h-4 w-4" aria-hidden /> {preview ? p({ en: "Hide preview", ur: "Preview band" }) : p({ en: "Preview", ur: "Preview" })}</button>}
            <button className="btn btn-ghost btn-sm" onClick={download}><Download className="h-4 w-4" aria-hidden /> {p({ en: "Download", ur: "Download" })}</button>
            <label htmlFor="cv-file" className="btn btn-ghost btn-sm cursor-pointer">{busy === "upload" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />} {p({ en: "Replace", ur: "Badlein" })}</label>
            <button className="btn btn-ghost btn-sm" onClick={toggleShare} disabled={busy === "share"} data-testid="cv-share">{cv.shared ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />} {cv.shared ? p({ en: "Hide from public portfolio", ur: "Public portfolio se chhupayein" }) : p({ en: "Show on public portfolio", ur: "Public portfolio par dikhayein" })}</button>
            <button className="btn btn-ghost btn-sm text-coral-700" onClick={remove} disabled={busy === "delete"} data-testid="cv-delete"><Trash2 className="h-4 w-4" aria-hidden /> {p({ en: "Delete", ur: "Delete" })}</button>
          </div>
          {preview && cv.url && <iframe src={cv.url} title={cv.fileName} className="h-[70vh] w-full rounded-xl border border-line bg-white" />}
        </div>
      ) : (
        isSupabaseMode && (
          <label htmlFor="cv-file" className="mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line p-8 text-center hover:border-jade-300">
            {busy === "upload" ? <Loader2 className="h-8 w-8 animate-spin text-jade-600" aria-hidden /> : <Upload className="h-8 w-8 text-jade-600" aria-hidden />}
            <span className="font-bold">{p({ en: "Upload your CV", ur: "Apna CV upload karein" })}</span>
            <span className="text-xs text-muted">PDF · DOCX · ≤ 5 MB</span>
          </label>
        )
      )}
      {msg && <p className="mt-3 text-sm font-semibold" role="status">{msg}</p>}
    </section>
  );
}
