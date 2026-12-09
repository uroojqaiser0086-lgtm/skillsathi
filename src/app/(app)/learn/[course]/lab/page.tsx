import { notFound } from "next/navigation";
import { labPlatformsFor } from "@content/lab";
import { LabHub } from "@/components/lab/LabHub";
import { getCourse } from "@/services/courseService";

export const dynamic = "force-dynamic";
export const metadata = { title: "Marketing Lab · SkillSathi" };

export default async function Page({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = await params;
  if (labPlatformsFor(slug).length === 0) notFound();
  const course = await getCourse(slug);
  if (!course) notFound();
  return <LabHub course={course} />;
}
