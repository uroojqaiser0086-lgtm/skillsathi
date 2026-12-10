"use client";
import { useParams } from "next/navigation";
import { ExerciseWorkspace } from "@/components/excel/ExerciseWorkspace";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ExerciseWorkspace id={id} />;
}
