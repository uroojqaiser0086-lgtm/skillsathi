// Marketing Lab challenges, from guided beginner tasks to tight-budget advanced ones.
// Goals are checked on the server against the simulated results.
import type { LabChallenge } from "./types";

export const CHALLENGES: LabChallenge[] = [
  // ---------------------------------------------------------------- beginner
  {
    slug: "fb-free-practice",
    platform: "facebook-ads",
    level: "beginner",
    businessSlug: null,
    title: { en: "Free practice", ur: "Free practice" },
    brief: {
      en: "Pick any business and build a campaign your way. No targets: just try things and see what changes.",
      ur: "Koi bhi business chunein aur apne tareeqe se campaign banayein. Koi target nahi: cheezein try karein aur dekhein kya badalta hai.",
    },
    goals: [],
    hints: [
      { en: "Start from the business goal, then choose the objective that matches it.", ur: "Business goal se shuru karein, phir us se milta objective chunein." },
    ],
    xp: 10,
  },
  {
    slug: "fb-bakery-first",
    platform: "facebook-ads",
    level: "beginner",
    businessSlug: "khoya-bakers",
    title: { en: "Your first campaign: birthday cakes", ur: "Pehli campaign: birthday cakes" },
    brief: {
      en: "Khoya Bakers wants more birthday cake orders on WhatsApp. Build a sensible campaign and score at least 75 out of 100 for campaign quality.",
      ur: "Khoya Bakers WhatsApp par zyada birthday cake orders chahti hai. Samajhdaar campaign banayein aur campaign quality mein kam az kam 75/100 lein.",
    },
    goals: [{ metric: "quality", op: ">=", value: 75, label: { en: "Campaign quality 75 or more", ur: "Campaign quality 75 ya zyada" } }],
    hints: [
      { en: "The bakery has no website and only delivers in Karachi.", ur: "Bakery ki website nahi aur sirf Karachi mein delivery hoti hai." },
      { en: "A 'birthday in the next month' behaviour exists in Ads Manager.", ur: "Ads Manager mein 'agle mahine birthday' wala behaviour maujood hai." },
    ],
    xp: 25,
  },
  {
    slug: "fb-restaurant-awareness",
    platform: "facebook-ads",
    level: "beginner",
    businessSlug: "smoky-tikka-house",
    title: { en: "New branch: get noticed", ur: "Nayi branch: nazar mein aayein" },
    brief: {
      en: "Smoky Tikka House opens in Islamabad next week. With PKR 15,000 or less in total, reach at least 120,000 people in Islamabad and Rawalpindi.",
      ur: "Smoky Tikka House agle hafte Islamabad mein khul raha hai. Kul PKR 15,000 ya kam mein Islamabad aur Rawalpindi ke kam az kam 120,000 logon tak pohanchein.",
    },
    goals: [{ metric: "reach", op: ">=", value: 120_000, label: { en: "Reach 120,000+ people in the target market", ur: "Target market ke 120,000+ logon tak reach" } }],
    maxTotalBudget: 15_000,
    hints: [
      { en: "Reach counts people, not clicks. Which objective is built for that?", ur: "Reach log ginti hai, clicks nahi. Kaunsa objective is ke liye bana hai?" },
      { en: "Too narrow an audience means the same people see the ad again and again.", ur: "Bohat tang audience ka matlab hai wahi log ad baar baar dekhte hain." },
    ],
    xp: 25,
  },
  {
    slug: "fb-hackathon-leads",
    platform: "facebook-ads",
    level: "beginner",
    businessSlug: "campus-coders",
    title: { en: "Fill the hackathon", ur: "Hackathon bharein" },
    brief: {
      en: "Get at least 150 registrations for Code & Chai with PKR 12,000 or less in total.",
      ur: "PKR 12,000 ya kam mein Code & Chai ke liye kam az kam 150 registrations lein.",
    },
    goals: [{ metric: "conversions", op: ">=", value: 150, label: { en: "150 registrations or more", ur: "150 ya zyada registrations" } }],
    maxTotalBudget: 12_000,
    hints: [
      { en: "Students fill short forms on their phones more than long websites.", ur: "Students phone par lambi website se zyada chhote form bharte hain." },
    ],
    xp: 25,
  },
  // ---------------------------------------------------------------- intermediate
  {
    slug: "fb-lawn-eid-roas",
    platform: "facebook-ads",
    level: "intermediate",
    businessSlug: "lawn-and-co",
    title: { en: "Eid collection: make it pay", ur: "Eid collection: munafa banayein" },
    brief: {
      en: "Spend up to PKR 50,000 on the Eid lawn launch and earn at least 4 rupees back for every rupee spent (ROAS 4.0).",
      ur: "Eid lawn launch par PKR 50,000 tak kharch karein aur har rupay ke badle kam az kam 4 rupay wapas laayein (ROAS 4.0).",
    },
    goals: [{ metric: "roas", op: ">=", value: 4, label: { en: "ROAS 4.0 or more", ur: "ROAS 4.0 ya zyada" } }],
    maxTotalBudget: 50_000,
    hints: [
      { en: "ROAS = sales revenue ÷ amount spent.", ur: "ROAS = sales ki aamdani ÷ kharch ki gayi raqam." },
      { en: "Who buys lawn suits online? Check gender, age and cities.", ur: "Online lawn suits kaun khareedta hai? Gender, umar aur shehar dekhein." },
    ],
    xp: 40,
  },
  {
    slug: "fb-skincare-cpa",
    platform: "facebook-ads",
    level: "intermediate",
    businessSlug: "noor-skin",
    title: { en: "Sunscreen at a low cost per sale", ur: "Kam cost per sale par sunscreen" },
    brief: {
      en: "Sell Noor Skin's sunscreen with a cost per purchase (CPA) of PKR 600 or less, and at least 70 purchases, spending up to PKR 60,000.",
      ur: "Noor Skin ka sunscreen PKR 600 ya kam cost per purchase (CPA) par bechein, aur kam az kam 70 purchases, PKR 60,000 tak kharch karke.",
    },
    goals: [
      { metric: "cpa", op: "<=", value: 600, label: { en: "CPA PKR 600 or less", ur: "CPA PKR 600 ya kam" } },
      { metric: "conversions", op: ">=", value: 70, label: { en: "70 purchases or more", ur: "70 ya zyada purchases" } },
    ],
    maxTotalBudget: 60_000,
    hints: [
      { en: "Avoid medical promises in skincare ads.", ur: "Skincare ads mein tibbi daawon se bachein." },
    ],
    xp: 40,
  },
  // ---------------------------------------------------------------- advanced
  {
    slug: "fb-sneakers-tight",
    platform: "facebook-ads",
    level: "advanced",
    businessSlug: "stepup-shoes",
    title: { en: "48 sales on a tight budget", ur: "Tang budget mein 48 sales" },
    brief: {
      en: "StepUp Shoes can only spend PKR 25,000 in total. Get at least 48 purchases and a ROAS of 9.5 or more.",
      ur: "StepUp Shoes sirf PKR 25,000 kharch kar sakta hai. Kam az kam 48 purchases aur 9.5 ya zyada ROAS hasil karein.",
    },
    goals: [
      { metric: "conversions", op: ">=", value: 48, label: { en: "48 purchases or more", ur: "48 ya zyada purchases" } },
      { metric: "roas", op: ">=", value: 9.5, label: { en: "ROAS 9.5 or more", ur: "ROAS 9.5 ya zyada" } },
    ],
    maxTotalBudget: 25_000,
    hints: [
      { en: "Every placement and creative must earn its place. Match creative shape to placements.", ur: "Har placement aur creative ko apni jagah kamani chahiye. Creative ki shape placements se milayein." },
    ],
    xp: 60,
  },
  {
    slug: "fb-laptop-leads",
    platform: "facebook-ads",
    level: "advanced",
    businessSlug: "bytehub-electronics",
    title: { en: "Cheap, useful leads", ur: "Saste, kaam ke leads" },
    brief: {
      en: "Collect at least 240 laptop-plan leads with a cost per lead of PKR 120 or less, spending no more than PKR 30,000.",
      ur: "PKR 30,000 se zyada kharch kiye baghair, PKR 120 ya kam cost per lead par kam az kam 240 laptop plan leads jama karein.",
    },
    goals: [
      { metric: "conversions", op: ">=", value: 240, label: { en: "240 leads or more", ur: "240 ya zyada leads" } },
      { metric: "cpa", op: "<=", value: 120, label: { en: "Cost per lead PKR 120 or less", ur: "Cost per lead PKR 120 ya kam" } },
    ],
    maxTotalBudget: 30_000,
    hints: [
      { en: "Leads from cities without a shop are wasted: the sales team can't serve them.", ur: "Jin shehron mein dukaan nahi wahan ke leads zaya hain: sales team unhein serve nahi kar sakti." },
    ],
    xp: 60,
  },
];

export function getChallenge(slug: string): LabChallenge | undefined {
  return CHALLENGES.find((c) => c.slug === slug);
}

/** Beginner is always open. Intermediate opens after 2 beginner goals met; advanced after 1 intermediate goal met. */
export function challengeUnlocked(c: LabChallenge, completed: Set<string>): boolean {
  if (c.level === "beginner") return true;
  const met = (lvl: LabChallenge["level"]) => CHALLENGES.filter((x) => x.level === lvl && x.goals.length > 0 && completed.has(x.slug)).length;
  if (c.level === "intermediate") return met("beginner") >= 2;
  return met("intermediate") >= 1;
}
