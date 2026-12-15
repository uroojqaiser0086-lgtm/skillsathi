import { Suspense } from "react";
import { JourneyView } from "@/components/journey/JourneyView";
import { listCourses } from "@/services/courseService";

export const dynamic = "force-dynamic";
export const metadata = { title: "Journey · SkillSathi" };

// New in the redesign: the 3D learning journey map, built from each course's real steps and progress.
export default async function Page() {
  const courses = await listCourses();
  return (
    <Suspense fallback={<div className="ss-jcanvas animate-pulse" aria-busy="true" />}>
      <JourneyView courses={courses} />
    </Suspense>
  );
}
