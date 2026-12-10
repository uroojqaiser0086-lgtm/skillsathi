"use client";
import { ExerciseWorkspace } from "@/components/excel/ExerciseWorkspace";
import { pkDayIndex } from "@content/excel-lab";

export default function Page() {
  return <ExerciseWorkspace id={`xl-daily-${pkDayIndex()}`} />;
}
