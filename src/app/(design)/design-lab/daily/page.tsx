"use client";
import { DesignWorkspace } from "@/components/design/DesignWorkspace";
import { pkDayIndex } from "@content/design-lab";

export default function Page() {
  return <DesignWorkspace id={`ds-daily-${pkDayIndex()}`} />;
}
