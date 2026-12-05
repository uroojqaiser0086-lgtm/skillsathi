import { notFound } from "next/navigation";
import { LessonView } from "@/components/LessonView";
import { getLesson } from "@/services/courseService";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ course: string; lesson: string }> }) {
  const { course, lesson } = await params;
  const b = await getLesson(course, lesson);
  if (!b) notFound();
  return <LessonView bundle={{ course: b.course, module: b.module, lesson: b.lesson, next: b.next }} />;
}
