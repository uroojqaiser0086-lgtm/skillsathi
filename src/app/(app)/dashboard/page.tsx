import { Dashboard } from "@/components/Dashboard";
import { listCoursesWithExercises } from "@/services/courseService";

export const dynamic = "force-dynamic";
export const metadata = { title: "Home · SkillSathi" };

export default async function Page() {
  const courses = await listCoursesWithExercises();
  return <Dashboard courses={courses} />;
}
