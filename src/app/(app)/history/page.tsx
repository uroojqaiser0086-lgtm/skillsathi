import { HistoryView } from "@/components/HistoryView";
import { listCourses } from "@/services/courseService";

export const dynamic = "force-dynamic";
export const metadata = { title: "History · SkillSathi" };

export default async function Page() {
  return <HistoryView courses={await listCourses()} />;
}
