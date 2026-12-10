"use client";
import Link from "next/link";
import { ActivityHub } from "@/components/activity/ActivityHub";
import { AdsSimulatorSection } from "@/components/activity/AdsSimulatorSection";
import { MARKETING_GROUPS } from "@content/marketing-studio";
import { useApp } from "@/components/AppProvider";

export default function Page() {
  const { p } = useApp();
  return (
    <ActivityHub
      lab="marketing"
      base="/marketing-studio"
      title={{ en: "Marketing Studio", ur: "Marketing Studio" }}
      intro={{ en: "Part of the Marketing Lab. Plan organic content, write captions that sell, manage comments and crises, and read ad data like an analyst, for fictional Pakistani businesses. Nothing is posted and no money is spent.", ur: "Marketing Lab ka hissa. Organic content plan karein, bechne wale captions likhein, comments aur crisis sambhalein, aur analyst ki tarah ad data parhein, fictional Pakistani businesses ke liye. Kuch post nahi hota aur koi paisa kharch nahi hota." }}
      afterLessons={<AdsSimulatorSection />}
      groups={[...MARKETING_GROUPS, { label: { en: "Challenges", ur: "Challenges" }, ids: ["mk-ch-a-launch", "mk-ch-b-crisis", "mk-ch-c-funnel", "mk-ch-d-sprint", "mk-ch-e-budget", "mk-capstone"] }]}
      extra={<div className="flex flex-wrap gap-x-5"><Link href="/daily/marketing" className="mt-3 inline-block text-sm font-semibold text-emerald-700 underline" data-testid="daily-marketing">{p({ en: "Today's marketing drill (+20 XP) →", ur: "Aaj ki marketing mashq (+20 XP) →" })}</Link><Link href="/learn/social-media-management/lab" className="mt-3 inline-block text-sm font-semibold text-indigo-700 underline">{p({ en: "Open the Facebook Ads simulator →", ur: "Facebook Ads simulator kholein →" })}</Link></div>}
    />
  );
}
