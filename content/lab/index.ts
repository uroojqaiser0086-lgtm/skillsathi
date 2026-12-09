// Marketing Lab registry. To add a platform later: add its id to LabPlatformId, add it
// here, add its challenges, and add a simulator under src/components/lab/<platform>/.
import type { LabPlatform } from "./types";

export const LAB_PLATFORMS: LabPlatform[] = [
  {
    id: "facebook-ads",
    name: { en: "Facebook Ads Manager", ur: "Facebook Ads Manager" },
    tagline: {
      en: "Build, launch and analyse simulated ad campaigns for Facebook and Instagram placements.",
      ur: "Facebook aur Instagram placements ke liye simulated ad campaigns banayein, launch karein aur analyse karein.",
    },
    courses: ["social-media-management"],
  },
];

export function labPlatformsFor(courseSlug: string): LabPlatform[] {
  return LAB_PLATFORMS.filter((p) => p.courses.includes(courseSlug));
}

export function getLabPlatform(id: string): LabPlatform | undefined {
  return LAB_PLATFORMS.find((p) => p.id === id);
}

export * from "./types";
export * from "./businesses";
export * from "./challenges";
export * from "./facebookAds";
