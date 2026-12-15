"use client";
import { FeatureGate } from "@/components/FeatureGate";
import { DesignWorkspace } from "@/components/design/DesignWorkspace";
import { pkDayIndex } from "@content/design-lab";

export default function Page() {
  return <FeatureGate feature="daily_drills"><DesignWorkspace id={`ds-daily-${pkDayIndex()}`} /></FeatureGate>;
}
