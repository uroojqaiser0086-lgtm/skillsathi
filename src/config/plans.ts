// Plan limits and prices. Change numbers here only; components read from this file.

export type PlanId = "free" | "premium";

export type PlanConfig = {
  id: PlanId;
  name: { en: string; ur: string };
  priceLabel: { en: string; ur: string };
  priceNote?: { en: string; ur: string };
  /** AI-marked (n8n) answers allowed per calendar month. */
  aiMarkedPerMonth: number;
  /** Questions to any AI mentor (Ask Sathi, lab mentors, simulated client chat) per calendar month. */
  tutorPerMonth: number;
  features: { en: string; ur: string }[];
};

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    name: { en: "Free", ur: "Free" },
    priceLabel: { en: "PKR 0", ur: "PKR 0" },
    aiMarkedPerMonth: 20,
    tutorPerMonth: 30,
    features: [
      { en: "All four courses: Excel for Work, Social Media Management, Freelancing Basics and Canva for Small Business", ur: "Chaaron courses: Kaam ke liye Excel, Social Media Management, Freelancing ki Bunyaad aur Chhote Businesses ke liye Canva" },
      { en: "20 AI-marked answers per month", ur: "Har mahine 20 AI-marked jawab" },
      { en: "Unlimited multiple choice practice", ur: "Multiple choice ki la mehdood practice" },
      { en: "All four practice labs", ur: "Chaaron practice labs" },
      { en: "30 AI mentor questions a month, shared by Ask Sathi and the lab mentors", ur: "Har mahine 30 AI mentor sawal, Ask Sathi aur lab mentors ke liye mila kar" },
      { en: "Basic progress: XP, streak, lessons", ur: "Basic progress: XP, streak, lessons" },
    ],
  },
  premium: {
    id: "premium",
    name: { en: "Premium", ur: "Premium" },
    priceLabel: { en: "PKR 499 / month", ur: "PKR 499 / mahina" },
    priceNote: { en: "Estimated price. No payments are taken yet.", ur: "Andaazan qeemat. Abhi koi payment nahi li jati." },
    aiMarkedPerMonth: 300,
    tutorPerMonth: 300,
    features: [
      { en: "Everything in Free", ur: "Free ki har cheez" },
      { en: "300 AI-marked answers per month", ur: "Har mahine 300 AI-marked jawab" },
      { en: "300 AI mentor questions per month", ur: "Har mahine 300 AI mentor sawal" },
      { en: "Detailed insights on every topic", ur: "Har topic par tafseeli insights" },
      { en: "New learning paths as they are added", ur: "Naye learning paths jaise hi shamil hon" },
    ],
  },
};

export function planLimit(plan: string | null | undefined): number {
  return (PLANS[(plan as PlanId) ?? "free"] ?? PLANS.free).aiMarkedPerMonth;
}

export function tutorLimit(plan: string | null | undefined): number {
  return (PLANS[(plan as PlanId) ?? "free"] ?? PLANS.free).tutorPerMonth;
}

/** The plan whose limits and content apply. Admins always get Premium; everyone else keeps their own plan. */
export function effectivePlan(p: { plan?: string | null; is_admin?: boolean | null } | null | undefined): PlanId {
  if (p?.is_admin) return "premium";
  return (p?.plan ?? "free") as PlanId;
}
