import { FeatureGate } from "@/components/FeatureGate";
import { MistakeGym } from "@/components/MistakeGym";
import { listCoursesWithExercises } from "@/services/courseService";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mistake Gym · SkillSathi" };

export default async function Page() {
  return <FeatureGate feature="mistake_gym"><MistakeGym courses={await listCoursesWithExercises()} /></FeatureGate>;
}
