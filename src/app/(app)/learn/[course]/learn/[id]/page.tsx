import { notFound } from "next/navigation";
import { findLesson } from "@content/learn";
import { LearnLessonView } from "@/components/learn/LearnLessonView";

export default async function Page({ params }: { params: Promise<{ course: string; id: string }> }) {
  const { course, id } = await params;
  const f = findLesson(id);
  if (!f || f.course !== course) notFound();
  return <LearnLessonView courseSlug={course} lessonId={id} />;
}
