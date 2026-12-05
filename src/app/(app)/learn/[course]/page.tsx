import { notFound } from "next/navigation";
import { LearningPath } from "@/components/LearningPath";
import { getCourse } from "@/services/courseService";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = await params;
  const course = await getCourse(slug);
  if (!course) notFound();
  return <LearningPath course={course} />;
}
