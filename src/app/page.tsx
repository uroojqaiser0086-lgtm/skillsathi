import { Landing } from "@/components/Landing";
import { courseOutline } from "@content/learn";
import { getLearnCatalog } from "@/lib/server/learnCatalog";
import { staticCourseOutlines } from "@/services/courseService";

// The landing page uses the static course list (titles only, no answers), so it works signed out.
// Module and lesson counts come from the Learn catalogue, the same source as /learn and course pages.
export default async function HomePage() {
  const courses = staticCourseOutlines();
  const cat = await getLearnCatalog(false);
  const outlines = Object.fromEntries(courses.map((c) => [c.slug, courseOutline(c.slug, cat)]));
  return <Landing courses={courses} outlines={outlines} />;
}
