// /api/cv: the learner's private CV.
//  GET                      -> metadata + a 10-minute signed URL to view/download
//  POST {action:"start"}    -> checks name/type/size and returns a one-time signed upload URL
//  POST {action:"finish"}   -> downloads the uploaded file, checks its real type, saves the row,
//                              removes the previous CV (replace) or deletes the upload if invalid
//  PATCH {shared}           -> show or hide the CV on the public portfolio
//  DELETE                   -> removes the file and the row
// CV contents are never sent to the AI model.
import { randomUUID } from "node:crypto";
import { CV_MAX_BYTES, CV_TYPES, cvTypeFromName, safeFileName, sniffCv, type CvInfo, type CvMime } from "@/lib/cv/rules";
import { context, json, MSG, readBody } from "@/lib/server/freelance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "cvs";
const DEMO = { en: "CV upload needs a signed-in account (not available in demo mode).", ur: "CV upload ke liye account zaroori hai (demo mein nahi)." };
const BAD_FILE = { en: "Only PDF or Word (.docx) files up to 5 MB.", ur: "Sirf PDF ya Word (.docx), 5 MB tak." };

type Row = { path: string; file_name: string; mime: CvMime; size_bytes: number; shared: boolean; uploaded_at: string };

export async function GET(req: Request) {
  const c = await context(req);
  if (!c.ok) return c.res;
  if (c.ctx.demo) return json({ ok: true, cv: null, demo: true });
  const { admin, userId } = c.ctx;
  const { data } = await admin.from("cv_files").select("path, file_name, mime, size_bytes, shared, uploaded_at").eq("user_id", userId).maybeSingle();
  if (!data) return json({ ok: true, cv: null });
  const r = data as Row;
  const { data: signed } = await admin.storage.from(BUCKET).createSignedUrl(r.path, 600, { download: new URL(req.url).searchParams.get("download") ? r.file_name : undefined });
  const cv: CvInfo = { fileName: r.file_name, mime: r.mime, size: r.size_bytes, shared: r.shared, uploadedAt: r.uploaded_at, url: signed?.signedUrl ?? null };
  return json({ ok: true, cv });
}

export async function POST(req: Request) {
  const b = await readBody(req, 4_000);
  if (!b.ok) return b.res;
  const c = await context(req);
  if (!c.ok) return c.res;
  if (c.ctx.demo) return json({ ok: false, code: "demo", message: DEMO }, 400);
  const { admin, userId } = c.ctx;

  if (b.body.action === "start") {
    const name = typeof b.body.name === "string" ? b.body.name : "";
    const size = Number(b.body.size);
    const mime = cvTypeFromName(name);
    if (!mime || b.body.type !== mime || !Number.isFinite(size) || size <= 0 || size > CV_MAX_BYTES) return json({ ok: false, code: "bad_file", message: BAD_FILE }, 400);
    const path = `${userId}/${randomUUID()}.${CV_TYPES[mime]}`;
    const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) {
      console.error("[cv] signed upload failed", error?.message);
      return json({ ok: false, code: "save_failed", message: MSG.save }, 500);
    }
    return json({ ok: true, path, token: data.token });
  }

  if (b.body.action === "finish") {
    const path = typeof b.body.path === "string" ? b.body.path : "";
    const name = typeof b.body.name === "string" ? safeFileName(b.body.name) : "";
    const mime = cvTypeFromName(name);
    if (!mime || !new RegExp(`^${userId}/[0-9a-f-]{36}\\.(pdf|docx)$`).test(path) || !path.endsWith(CV_TYPES[mime])) return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
    const { data: blob, error } = await admin.storage.from(BUCKET).download(path);
    if (error || !blob) return json({ ok: false, code: "missing", message: { en: "Upload didn't finish. Please try again.", ur: "Upload mukammal nahi hua. Dobara koshish karein." } }, 400);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes.length > CV_MAX_BYTES || !sniffCv(bytes, mime)) {
      await admin.storage.from(BUCKET).remove([path]);
      return json({ ok: false, code: "bad_file", message: BAD_FILE }, 400);
    }
    const { data: old } = await admin.from("cv_files").select("path, shared").eq("user_id", userId).maybeSingle();
    const now = new Date().toISOString();
    const { error: upErr } = await admin.from("cv_files").upsert({ user_id: userId, path, file_name: name, mime, size_bytes: bytes.length, shared: old?.shared ?? false, uploaded_at: now, updated_at: now });
    if (upErr) {
      await admin.storage.from(BUCKET).remove([path]);
      console.error("[cv] save failed", upErr.message);
      return json({ ok: false, code: "save_failed", message: MSG.save }, 500);
    }
    if (old?.path && old.path !== path) await admin.storage.from(BUCKET).remove([old.path]);
    return json({ ok: true });
  }
  return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
}

export async function PATCH(req: Request) {
  const b = await readBody(req, 1_000);
  if (!b.ok) return b.res;
  const c = await context(req);
  if (!c.ok) return c.res;
  if (c.ctx.demo) return json({ ok: false, code: "demo", message: DEMO }, 400);
  if (typeof b.body.shared !== "boolean") return json({ ok: false, code: "bad_request", message: MSG.bad }, 400);
  const { error } = await c.ctx.admin.from("cv_files").update({ shared: b.body.shared, updated_at: new Date().toISOString() }).eq("user_id", c.ctx.userId);
  if (error) return json({ ok: false, code: "save_failed", message: MSG.save }, 500);
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  const c = await context(req);
  if (!c.ok) return c.res;
  if (c.ctx.demo) return json({ ok: false, code: "demo", message: DEMO }, 400);
  const { admin, userId } = c.ctx;
  const { data } = await admin.from("cv_files").select("path").eq("user_id", userId).maybeSingle();
  if (data?.path) await admin.storage.from(BUCKET).remove([data.path]);
  await admin.from("cv_files").delete().eq("user_id", userId);
  return json({ ok: true });
}
