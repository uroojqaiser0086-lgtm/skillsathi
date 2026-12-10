"use client";
// Today's drill for the Marketing Studio or Freelancing practice (new every day, Pakistan time).
import { useParams } from "next/navigation";
import { ActivityWorkspace } from "@/components/activity/ActivityWorkspace";
import { pkDayIndex } from "@content/activities";

export default function Page() {
  const { lab } = useParams<{ lab: string }>();
  const fl = lab === "freelance";
  return <ActivityWorkspace id={`${fl ? "fl" : "mk"}-daily-${pkDayIndex()}`} back={fl ? { href: "/freelance-practice", label: { en: "Freelancing practice", ur: "Freelancing practice" } } : { href: "/marketing-studio", label: { en: "Marketing Studio", ur: "Marketing Studio" } }} />;
}
