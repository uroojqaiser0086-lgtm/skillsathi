// GET /api/courses: the published course outlines (no answers), for client pages such as
// onboarding and settings that can't import the server-only course service.
import { NextResponse } from "next/server";
import { listCourses } from "@/services/courseService";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ ok: true, courses: await listCourses() });
  } catch (e) {
    console.error("[courses] list failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, courses: [] }, { status: 500 });
  }
}
