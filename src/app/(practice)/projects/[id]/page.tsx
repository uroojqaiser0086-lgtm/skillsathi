"use client";
import { useParams } from "next/navigation";
import { ActivityWorkspace } from "@/components/activity/ActivityWorkspace";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ActivityWorkspace id={id} back={{ href: "/projects", label: { en: "Build a Business", ur: "Business banayein" } }} />;
}
