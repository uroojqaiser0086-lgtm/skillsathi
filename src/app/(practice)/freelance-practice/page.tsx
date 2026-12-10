"use client";
import Link from "next/link";
import { ActivityHub } from "@/components/activity/ActivityHub";
import { FREELANCE_ACTIVITY_GROUPS } from "@content/freelance/activities";
import { useApp } from "@/components/AppProvider";

export default function Page() {
  const { p } = useApp();
  return (
    <ActivityHub
      lab="freelance"
      base="/freelance-practice"
      title={{ en: "Freelancing practice", ur: "Freelancing practice" }}
      intro={{ en: "Short drills for the skills clients judge you on: pricing after fees, spotting unsafe jobs, clarifying a brief and handling scope creep. Then use them in the simulated marketplace.", ur: "Un skills ki mukhtasar mashq jin par client parakhte hain: fees ke baad qeemat, ghair mehfooz jobs pehchanna, brief wazeh karna aur scope creep sambhalna. Phir simulated marketplace mein istemal karein." }}
      groups={FREELANCE_ACTIVITY_GROUPS}
      extra={<div className="flex flex-wrap gap-x-5"><Link href="/daily/freelance" className="mt-3 inline-block text-sm font-semibold text-emerald-700 underline" data-testid="daily-freelance">{p({ en: "Today's freelancing drill (+20 XP) →", ur: "Aaj ki freelancing mashq (+20 XP) →" })}</Link><Link href="/freelance" className="mt-3 inline-block text-sm font-semibold text-indigo-700 underline">{p({ en: "Open the Freelancing Lab marketplace →", ur: "Freelancing Lab marketplace kholein →" })}</Link></div>}
    />
  );
}
