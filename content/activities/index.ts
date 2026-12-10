// Registry of every practice activity (Marketing Lab expansion, Freelancing Lab practice,
// cross-course projects), so one API route and one workspace serve them all.
import type { Activity } from "@/lib/activity/types";
import { MARKETING_ACTIVITIES } from "../marketing-studio";
import { FREELANCE_ACTIVITIES } from "../freelance/activities";
import { CROSS_ACTIVITIES } from "../cross";

export const ACTIVITIES: Activity[] = [...MARKETING_ACTIVITIES, ...FREELANCE_ACTIVITIES, ...CROSS_ACTIVITIES];
export const getActivity = (id: string) => ACTIVITIES.find((a) => a.id === id);
