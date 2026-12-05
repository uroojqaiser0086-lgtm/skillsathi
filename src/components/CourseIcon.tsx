import { Briefcase, Megaphone, Palette, Sheet } from "lucide-react";

/** The icon for a course, by its icon key. */
export function CourseIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = icon === "sheet" ? Sheet : icon === "briefcase" ? Briefcase : icon === "palette" ? Palette : Megaphone;
  return <Icon className={className} aria-hidden />;
}
