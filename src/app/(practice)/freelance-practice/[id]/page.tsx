"use client";
import { useParams } from "next/navigation";
import { ActivityWorkspace } from "@/components/activity/ActivityWorkspace";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ActivityWorkspace id={id} back={{ href: "/freelance-practice", label: { en: "Freelancing practice", ur: "Freelancing practice" } }} />;
}
