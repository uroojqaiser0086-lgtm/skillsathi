// Facebook Ads Manager simulation: the menus a learner picks from.
// Every number here is SIMULATED for teaching. None of it is real Meta data.
import type { Bi, Cta, Destination, Objective, Placement } from "./types";

export const OBJECTIVES: { id: Objective; name: Bi; good: Bi; example: Bi; result: Bi }[] = [
  {
    id: "awareness",
    name: { en: "Awareness", ur: "Awareness" },
    good: {
      en: "Show your ad to as many people as possible in your audience, so they remember your brand. Facebook optimises for reach, not clicks.",
      ur: "Apna ad audience mein zyada se zyada logon ko dikhayein taake woh brand yaad rakhein. Facebook reach par focus karta hai, clicks par nahi.",
    },
    example: { en: "A restaurant opening a new branch wants the whole area to know.", ur: "Restaurant ki nayi branch khul rahi hai aur poore ilaqe ko pata chalna chahiye." },
    result: { en: "Reach", ur: "Reach" },
  },
  {
    id: "traffic",
    name: { en: "Traffic", ur: "Traffic" },
    good: {
      en: "Send people to a place: your website, menu page or WhatsApp. Facebook looks for people likely to click.",
      ur: "Logon ko kisi jagah bhejein: website, menu page ya WhatsApp. Facebook un logon ko dhoondta hai jo click karne ka imkaan rakhte hain.",
    },
    example: { en: "A bakery wants people to open its online menu.", ur: "Bakery chahti hai log uska online menu kholein." },
    result: { en: "Link clicks", ur: "Link clicks" },
  },
  {
    id: "engagement",
    name: { en: "Engagement", ur: "Engagement" },
    good: {
      en: "Get likes, comments, shares or messages. Good for building a community or starting chats on WhatsApp or Messenger.",
      ur: "Likes, comments, shares ya messages hasil karein. Community banane ya WhatsApp/Messenger par baat shuru karne ke liye acha hai.",
    },
    example: { en: "A brand wants more comments on a giveaway post.", ur: "Brand chahta hai giveaway post par zyada comments aayein." },
    result: { en: "Post engagements", ur: "Post engagements" },
  },
  {
    id: "leads",
    name: { en: "Leads", ur: "Leads" },
    good: {
      en: "Collect contact details from interested people, often with a short form inside Facebook (an instant form).",
      ur: "Dilchaspi rakhne walon se contact details lein, aksar Facebook ke andar chhote form (instant form) se.",
    },
    example: { en: "A society collects registrations for an event.", ur: "Society event ke liye registrations jama karti hai." },
    result: { en: "Leads", ur: "Leads" },
  },
  {
    id: "sales",
    name: { en: "Sales", ur: "Sales" },
    good: {
      en: "Find people likely to buy. Facebook optimises for purchases on your website or orders on WhatsApp.",
      ur: "Un logon ko dhoondein jo khareedne ka imkaan rakhte hain. Facebook website par purchase ya WhatsApp order ke liye optimise karta hai.",
    },
    example: { en: "A clothing brand wants online orders for its Eid collection.", ur: "Clothing brand Eid collection ke online orders chahta hai." },
    result: { en: "Purchases", ur: "Purchases" },
  },
];

export const DESTINATIONS: { id: Destination; name: Bi; help: Bi; objectives: Objective[] }[] = [
  { id: "website", name: { en: "Website", ur: "Website" }, help: { en: "People land on your website or online store.", ur: "Log aap ki website ya online store par jaate hain." }, objectives: ["traffic", "leads", "sales"] },
  { id: "whatsapp", name: { en: "WhatsApp", ur: "WhatsApp" }, help: { en: "A chat opens with your business on WhatsApp.", ur: "Aap ke business ke saath WhatsApp chat khulti hai." }, objectives: ["traffic", "engagement", "leads", "sales"] },
  { id: "instant_form", name: { en: "Instant form", ur: "Instant form" }, help: { en: "A short form opens inside Facebook. Fast to fill on a phone.", ur: "Facebook ke andar chhota form khulta hai. Phone par jaldi bhar jata hai." }, objectives: ["leads"] },
  { id: "page", name: { en: "On your ad / Page", ur: "Ad / Page par" }, help: { en: "People react to the ad itself or visit your Facebook Page.", ur: "Log khud ad par react karte hain ya Facebook Page dekhte hain." }, objectives: ["awareness", "engagement"] },
];

/** Simulated number of Facebook and Instagram users per city (people aged 18+). */
export const CITIES: { id: string; name: Bi; users: number }[] = [
  { id: "pk", name: { en: "Pakistan (all)", ur: "Poora Pakistan" }, users: 46_000_000 },
  { id: "karachi", name: { en: "Karachi", ur: "Karachi" }, users: 9_500_000 },
  { id: "lahore", name: { en: "Lahore", ur: "Lahore" }, users: 8_000_000 },
  { id: "faisalabad", name: { en: "Faisalabad", ur: "Faisalabad" }, users: 2_600_000 },
  { id: "rawalpindi", name: { en: "Rawalpindi", ur: "Rawalpindi" }, users: 2_100_000 },
  { id: "peshawar", name: { en: "Peshawar", ur: "Peshawar" }, users: 1_900_000 },
  { id: "islamabad", name: { en: "Islamabad", ur: "Islamabad" }, users: 1_600_000 },
  { id: "multan", name: { en: "Multan", ur: "Multan" }, users: 1_500_000 },
  { id: "hyderabad", name: { en: "Hyderabad", ur: "Hyderabad" }, users: 1_200_000 },
  { id: "gujranwala", name: { en: "Gujranwala", ur: "Gujranwala" }, users: 1_200_000 },
  { id: "quetta", name: { en: "Quetta", ur: "Quetta" }, users: 800_000 },
  { id: "sialkot", name: { en: "Sialkot", ur: "Sialkot" }, users: 700_000 },
];

/** Share of users (simulated) in each age band. */
export const AGE_BANDS: { from: number; to: number; share: number }[] = [
  { from: 18, to: 24, share: 0.34 },
  { from: 25, to: 34, share: 0.36 },
  { from: 35, to: 44, share: 0.16 },
  { from: 45, to: 54, share: 0.08 },
  { from: 55, to: 65, share: 0.06 },
];
export const AGE_MIN = 18;
export const AGE_MAX = 65;

/** Simulated split. On Pakistani social media, more users are men, so women-only audiences are smaller. */
export const GENDER_SHARE = { all: 1, men: 0.74, women: 0.26 } as const;

export const INTERESTS: { id: string; name: Bi; share: number }[] = [
  { id: "fashion", name: { en: "Fashion", ur: "Fashion" }, share: 0.3 },
  { id: "eastern_wear", name: { en: "Eastern wear and lawn", ur: "Eastern wear aur lawn" }, share: 0.16 },
  { id: "online_shopping", name: { en: "Online shopping", ur: "Online shopping" }, share: 0.36 },
  { id: "weddings", name: { en: "Weddings", ur: "Shaadiyan" }, share: 0.15 },
  { id: "beauty", name: { en: "Beauty", ur: "Beauty" }, share: 0.2 },
  { id: "skincare", name: { en: "Skincare", ur: "Skincare" }, share: 0.14 },
  { id: "food", name: { en: "Food and drink", ur: "Khana peena" }, share: 0.45 },
  { id: "desserts", name: { en: "Desserts and baking", ur: "Meethay aur baking" }, share: 0.18 },
  { id: "restaurants", name: { en: "Restaurants", ur: "Restaurants" }, share: 0.28 },
  { id: "bbq", name: { en: "BBQ and desi food", ur: "BBQ aur desi khana" }, share: 0.14 },
  { id: "sneakers", name: { en: "Sneakers", ur: "Sneakers" }, share: 0.08 },
  { id: "sports", name: { en: "Sports and fitness", ur: "Sports aur fitness" }, share: 0.26 },
  { id: "cricket", name: { en: "Cricket", ur: "Cricket" }, share: 0.48 },
  { id: "technology", name: { en: "Technology", ur: "Technology" }, share: 0.27 },
  { id: "mobile_phones", name: { en: "Mobile phones", ur: "Mobile phones" }, share: 0.34 },
  { id: "gaming", name: { en: "Gaming", ur: "Gaming" }, share: 0.2 },
  { id: "programming", name: { en: "Programming", ur: "Programming" }, share: 0.05 },
  { id: "higher_education", name: { en: "Higher education", ur: "Aala taleem" }, share: 0.17 },
  { id: "entrepreneurship", name: { en: "Entrepreneurship", ur: "Karobar shuru karna" }, share: 0.11 },
  { id: "travel", name: { en: "Travel", ur: "Safar" }, share: 0.24 },
  { id: "parenting", name: { en: "Parenting", ur: "Bachon ki parwarish" }, share: 0.13 },
];

export const BEHAVIOURS: { id: string; name: Bi; share: number }[] = [
  { id: "engaged_shoppers", name: { en: "Engaged shoppers (clicked 'Shop now' recently)", ur: "Engaged shoppers (haal hi mein 'Shop now' click kiya)" }, share: 0.28 },
  { id: "university_students", name: { en: "University students", ur: "University students" }, share: 0.14 },
  { id: "new_smartphone", name: { en: "Uses a new smartphone", ur: "Naya smartphone use karte hain" }, share: 0.12 },
  { id: "birthday_soon", name: { en: "Birthday in the next month", ur: "Agle mahine birthday" }, share: 0.08 },
  { id: "small_business_owners", name: { en: "Small business owners", ur: "Chhote business owners" }, share: 0.05 },
  { id: "frequent_travellers", name: { en: "Frequent travellers", ur: "Aksar safar karne wale" }, share: 0.06 },
  { id: "parents", name: { en: "Parents", ur: "Walidain" }, share: 0.22 },
];

export const LANGUAGES: { id: string; name: Bi; share: number }[] = [
  { id: "urdu", name: { en: "Urdu", ur: "Urdu" }, share: 0.85 },
  { id: "english", name: { en: "English", ur: "English" }, share: 0.45 },
];

export const PLACEMENTS: { id: Placement; name: Bi; vertical: boolean; weight: number; cpm: number }[] = [
  { id: "fb_feed", name: { en: "Facebook Feed", ur: "Facebook Feed" }, vertical: false, weight: 0.3, cpm: 1 },
  { id: "fb_stories", name: { en: "Facebook Stories", ur: "Facebook Stories" }, vertical: true, weight: 0.1, cpm: 0.85 },
  { id: "fb_reels", name: { en: "Facebook Reels", ur: "Facebook Reels" }, vertical: true, weight: 0.12, cpm: 0.8 },
  { id: "ig_feed", name: { en: "Instagram Feed", ur: "Instagram Feed" }, vertical: false, weight: 0.2, cpm: 1.1 },
  { id: "ig_stories", name: { en: "Instagram Stories", ur: "Instagram Stories" }, vertical: true, weight: 0.13, cpm: 0.9 },
  { id: "ig_reels", name: { en: "Instagram Reels", ur: "Instagram Reels" }, vertical: true, weight: 0.15, cpm: 0.85 },
];

export const CTAS: { id: Cta; name: Bi }[] = [
  { id: "shop_now", name: { en: "Shop now", ur: "Shop now" } },
  { id: "order_now", name: { en: "Order now", ur: "Order now" } },
  { id: "send_whatsapp", name: { en: "Send WhatsApp message", ur: "WhatsApp message bhejein" } },
  { id: "learn_more", name: { en: "Learn more", ur: "Learn more" } },
  { id: "sign_up", name: { en: "Sign up", ur: "Sign up" } },
  { id: "register", name: { en: "Register", ur: "Register" } },
  { id: "book_now", name: { en: "Book now", ur: "Book now" } },
  { id: "get_offer", name: { en: "Get offer", ur: "Get offer" } },
  { id: "contact_us", name: { en: "Contact us", ur: "Contact us" } },
];

/** Which buttons suit which objective and destination (used for feedback, never to block). */
export const CTA_FIT: Record<Cta, { objectives: Objective[]; destinations: Destination[] }> = {
  shop_now: { objectives: ["sales", "traffic"], destinations: ["website"] },
  order_now: { objectives: ["sales", "traffic"], destinations: ["website", "whatsapp"] },
  send_whatsapp: { objectives: ["sales", "engagement", "leads", "traffic"], destinations: ["whatsapp"] },
  learn_more: { objectives: ["awareness", "traffic", "leads", "engagement"], destinations: ["website", "page", "instant_form"] },
  sign_up: { objectives: ["leads"], destinations: ["instant_form", "website"] },
  register: { objectives: ["leads"], destinations: ["instant_form", "website"] },
  book_now: { objectives: ["sales", "leads", "traffic"], destinations: ["website", "whatsapp"] },
  get_offer: { objectives: ["sales", "traffic", "awareness"], destinations: ["website", "whatsapp", "page"] },
  contact_us: { objectives: ["leads", "engagement"], destinations: ["whatsapp", "instant_form", "page"] },
};

/** Simulated minimum and maximum spend, PKR. */
export const MIN_DAILY_BUDGET = 300;
export const MAX_TOTAL_BUDGET = 500_000;
export const MAX_DAYS = 30;
