// Client-side access to the course list (through /api/courses).
import type { PublicCourse } from "@/lib/types";

export async function fetchCourses(): Promise<PublicCourse[]> {
  const res = await fetch("/api/courses", { cache: "no-store" });
  const j = (await res.json().catch(() => ({ courses: [] }))) as { courses?: PublicCourse[] };
  return j.courses ?? [];
}
