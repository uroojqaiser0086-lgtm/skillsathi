import { LearnLessonView } from "@/components/learn/LearnLessonView";

// Lessons can come from code or from admin edits (loaded in the browser), so the view itself shows
// "not found" when an id doesn't exist.
export default async function Page({ params }: { params: Promise<{ course: string; id: string }> }) {
  const { course, id } = await params;
  return <LearnLessonView courseSlug={course} lessonId={id} />;
}
