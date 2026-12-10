"use client";
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { ActivityHub } from "@/components/activity/ActivityHub";
import { CROSS_GROUPS } from "@content/cross";
import { useApp } from "@/components/AppProvider";

export default function Page() {
  const { p } = useApp();
  return (
    <ActivityHub
      lab="cross"
      base="/projects"
      title={{ en: "Build a Business with SkillSathi", ur: "SkillSathi ke saath Business banayein" }}
      intro={{ en: "One small fictional business runs through all four courses: brand and design (Canva), price and profit (Excel), launch marketing (Social media) and selling a service (Freelancing). Finish with a one-page business plan your family could follow.", ur: "Ek chhota fictional business chaaron courses se guzarta hai: brand aur design (Canva), qeemat aur munafa (Excel), launch marketing (Social media) aur service bechna (Freelancing). Aakhir mein ek safhe ka business plan." }}
      groups={CROSS_GROUPS}
      extra={
        <Link href="/weekly" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-indigo-700 underline" data-testid="weekly-link">
          <CalendarClock className="h-4 w-4" aria-hidden /> {p({ en: "This week's challenge →", ur: "Is hafte ka challenge →" })}
        </Link>
      }
    />
  );
}
