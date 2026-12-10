"use client";
// This week's challenge (changes every Thursday, Pakistan time). XP is paid once per week.
import { ActivityWorkspace } from "@/components/activity/ActivityWorkspace";
import { weekIndex } from "@content/activities";

export default function Page() {
  return <ActivityWorkspace id={`wk-${weekIndex()}`} back={{ href: "/projects", label: { en: "Projects", ur: "Projects" } }} />;
}
