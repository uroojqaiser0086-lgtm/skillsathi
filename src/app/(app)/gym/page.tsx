import { MistakeGym } from "@/components/MistakeGym";
import { listCoursesWithExercises } from "@/services/courseService";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mistake Gym · SkillSathi" };

export default async function Page() {
  return <MistakeGym courses={await listCoursesWithExercises()} />;
}
