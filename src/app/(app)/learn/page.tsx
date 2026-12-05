import { CourseList } from "@/components/CourseList";
import { listCourses } from "@/services/courseService";

export const dynamic = "force-dynamic";
export const metadata = { title: "Learn · SkillSathi" };

export default async function Page() {
  return <CourseList courses={await listCourses()} />;
}
