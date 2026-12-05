import "server-only";
import { timingSafeEqual } from "node:crypto";

/** True when the request carries the shared n8n key in the X-Api-Key header. */
export function isFromN8n(req: Request): boolean {
  const key = process.env.N8N_API_KEY;
  const got = req.headers.get("x-api-key");
  if (!key || !got) return false;
  const a = Buffer.from(key);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Webhook URL of another n8n workflow, next to the grading one unless set explicitly. */
export function n8nUrl(envName: string, path: string): string | null {
  const explicit = process.env[envName];
  if (explicit) return explicit;
  const grade = process.env.N8N_GRADE_URL;
  if (!grade) return null;
  return grade.replace(/\/[^/]+$/, `/${path}`);
}
