// Marketing Lab expansion ("Marketing Studio"): strategy, copy, community, ads analysis,
// challenges and a capstone. Lives beside the Facebook Ads simulator in the Marketing Lab.
import type { Activity } from "@/lib/activity/types";
import { STRATEGY } from "./strategy";
import { COMMUNITY } from "./community";
import { ADS } from "./ads";
import { MCAP, MK_CHALLENGES } from "./challenges";

export const MARKETING_ACTIVITIES: Activity[] = [...STRATEGY, ...COMMUNITY, ...ADS, ...MK_CHALLENGES, MCAP];
export const MARKETING_GROUPS = [
  { id: "strategy", label: { en: "Organic strategy", ur: "Organic strategy" }, ids: ["mk-m1-persona", "mk-m2-smart", "mk-m3-calendar", "mk-m4-captions"] },
  { id: "community", label: { en: "Community management", ur: "Community management" }, ids: ["mk-m5-inbox", "mk-m6-crisis"] },
  { id: "ads", label: { en: "Ads analyst", ur: "Ads analyst" }, ids: ["mk-m7-abtest", "mk-m8-funnel", "mk-m9-fatigue"] },
];
