"use client";
import { FeatureGate } from "@/components/FeatureGate";
import { ExerciseWorkspace } from "@/components/excel/ExerciseWorkspace";
import { pkDayIndex } from "@content/excel-lab";

export default function Page() {
  return <FeatureGate feature="daily_drills"><ExerciseWorkspace id={`xl-daily-${pkDayIndex()}`} /></FeatureGate>;
}
