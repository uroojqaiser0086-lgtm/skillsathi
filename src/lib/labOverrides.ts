// Admin-managed settings for practice-lab exercises (Admin console → Simulations): archive an
// exercise, change its level label or its pass mark. Stored in app_settings "lab_overrides".
export type LabLevel = "beginner" | "intermediate" | "advanced";
export type LabOverride = { hidden?: boolean; passMark?: number; level?: LabLevel };
export type LabOverrides = Record<string, LabOverride>;

export const passMarkFor = (id: string, fallback: number, ov: LabOverrides = {}) => {
  const m = ov[id]?.passMark;
  return typeof m === "number" && m >= 1 && m <= 100 ? m : fallback;
};
export const levelFor = (id: string, fallback: LabLevel, ov: LabOverrides = {}) => ov[id]?.level ?? fallback;
export const isArchived = (id: string, ov: LabOverrides = {}) => ov[id]?.hidden === true;
