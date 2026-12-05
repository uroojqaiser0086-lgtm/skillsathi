import { ProgressView } from "@/components/ProgressView";
import { listCourses } from "@/services/courseService";

export const dynamic = "force-dynamic";
export const metadata = { title: "Progress · SkillSathi" };

export default async function Page() {
  return <ProgressView courses={await listCourses()} />;
}
