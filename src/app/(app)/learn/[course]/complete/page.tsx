import { notFound } from "next/navigation";
import { CourseComplete } from "@/components/cert/CourseComplete";
import { getCourse } from "@/services/courseService";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = await params;
  const course = await getCourse(slug);
  if (!course) notFound();
  return <CourseComplete course={course} />;
}
