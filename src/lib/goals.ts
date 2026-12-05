import type { DictKey } from "./i18n";

export const GOALS: { id: string; key: DictKey }[] = [
  { id: "job", key: "goalJob" },
  { id: "freelance", key: "goalFreelance" },
  { id: "business", key: "goalBusiness" },
  { id: "cv", key: "goalCv" },
];

export const LEVELS: { id: "beginner" | "some" | "confident"; key: DictKey }[] = [
  { id: "beginner", key: "levelBeginner" },
  { id: "some", key: "levelSome" },
  { id: "confident", key: "levelConfident" },
];
