"use client";
// "Back to journey": shown on a lesson, practice or lab page that was opened from the journey map.
// The journey remembers the course, the selected step and the camera view (sessionStorage), so
// coming back lands exactly where the learner left.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "../AppProvider";
import { Ic } from "../ds/Icon";

const RETURN_KEY = "ss_journey_return"; // same key as JourneyView

export function BackToJourney() {
  const { p } = useApp();
  const path = usePathname();
  const [back, setBack] = useState<string | null>(null);
  useEffect(() => {
    try {
      const r = JSON.parse(sessionStorage.getItem(RETURN_KEY) ?? "null") as { href?: string; back?: string } | null;
      setBack(r?.href && r.back && path === r.href ? r.back : null);
    } catch {
      setBack(null);
    }
  }, [path]);
  if (!back) return null;
  return (
    <Link href={back} className="btn btn-ghost btn-sm mb-4 w-fit" data-testid="back-to-journey">
      <Ic name="journey" className="h-4 w-4" /> {p({ en: "Back to journey", ur: "Journey par wapas" })}
    </Link>
  );
}
