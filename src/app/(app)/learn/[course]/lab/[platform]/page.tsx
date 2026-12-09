import { Suspense } from "react";
import { notFound } from "next/navigation";
import { labPlatformsFor } from "@content/lab";
import { AdsManager } from "@/components/lab/fb/AdsManager";

export const metadata = { title: "Ads Manager simulation · SkillSathi" };

export default async function Page({ params }: { params: Promise<{ course: string; platform: string }> }) {
  const { course, platform } = await params;
  // Only platforms registered for this course; only Facebook Ads Manager exists so far.
  if (!labPlatformsFor(course).some((p) => p.id === platform) || platform !== "facebook-ads") notFound();
  return (
    <Suspense>
      <AdsManager courseSlug={course} />
    </Suspense>
  );
}
