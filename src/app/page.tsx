import { Landing } from "@/components/Landing";
import { staticCourseOutlines } from "@/services/courseService";

// The landing page uses the static outline (titles only, no answers), so it works signed out.
export default function HomePage() {
  return <Landing courses={staticCourseOutlines()} />;
}
