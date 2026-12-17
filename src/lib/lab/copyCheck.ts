// Instant feedback on ad copy, by rules (no AI, no cost). The Marketing Mentor can give a
// deeper AI review on request. Score 0 to 1 feeds the simulation.
import { isGibberish } from "@/lib/quality/gibberish";
import { CITIES, CTA_FIT, type Bi, type FbCampaignConfig, type LabBusiness } from "@content/lab";

export type CopyTip = { kind: "good" | "fix"; text: Bi };
export type CopyReport = { score: number; tips: CopyTip[]; offerClear: boolean; relevance: number };

const RISKY = ["guarantee", "guaranteed", "100% cure", "cures", "cure ", "miracle", "permanent", "best in the world", "no side effect", "doctor approved"];
const ACTION = ["order", "shop", "buy", "register", "sign up", "signup", "book", "whatsapp", "dm", "message", "visit", "apply", "join", "call", "try", "grab", "khareed", "mangwa"];
const OFFER = /(pkr|rs\.?|rupees?|\d+\s?%|\bfree\b|\boff\b|discount|deal|offer|save|0% markup|instal|qist|\d{3,})/i;

const g = (en: string, ur: string): CopyTip => ({ kind: "good", text: { en, ur } });
const f = (en: string, ur: string): CopyTip => ({ kind: "fix", text: { en, ur } });

export function checkCopy(c: FbCampaignConfig, business: LabBusiness): CopyReport {
  const { primaryText, headline, description, cta } = c.ad;
  const all = `${primaryText} ${headline} ${description}`;
  const lower = all.toLowerCase();
  const tips: CopyTip[] = [];
  let score = 0.5;

  // Length
  const pt = primaryText.trim();
  if (!pt) {
    tips.push(f("Write the primary text: the words above the image.", "Primary text likhein: image ke upar wale alfaaz."));
    score -= 0.25;
  } else if (pt.length < 30) {
    tips.push(f("Your primary text is very short. Say what you offer and why it matters.", "Primary text bohat chhota hai. Batayein kya pesh kar rahe hain aur kyun ahem hai."));
    score -= 0.1;
  } else if (pt.length > 300) {
    tips.push(f("Long text gets cut after about 125 characters. Put the key message first.", "Lamba text taqreeban 125 characters ke baad kat jata hai. Ahem baat pehle likhein."));
    score -= 0.05;
  } else {
    tips.push(g("Primary text is a good length for mobile.", "Primary text mobile ke liye munasib lamba hai."));
    score += 0.05;
  }
  if ([primaryText, headline, description].some((x) => x.trim() && isGibberish(x))) {
    tips.push(f("This doesn't look like real ad text. Write real words: what you sell, the offer and what to do next.", "Yeh asal ad text nahi lagta. Asal alfaz likhein: kya bechte hain, offer, aur aage kya karna hai."));
    score -= 0.5;
  }
  const hl = headline.trim();
  if (hl && hl.length > 40) {
    tips.push(f("Headlines over 40 characters get cut off. Make it shorter.", "40 characters se lambi headline kat jati hai. Chhoti karein."));
    score -= 0.05;
  } else if (hl) score += 0.05;
  if (description.trim().length > 30) tips.push(f("Descriptions over about 30 characters are often hidden. Keep it short.", "Taqreeban 30 characters se lambi description aksar chhup jati hai. Chhoti rakhein."));

  // Relevance to the business
  const hits = business.keywords.filter((k) => lower.includes(k)).length;
  const relevance = Math.min(1, hits / 3);
  if (hits === 0) {
    tips.push(f("The copy doesn't mention what the business sells. Name the product.", "Copy mein business ka product nahi. Product ka naam likhein."));
    score -= 0.15;
  } else if (hits >= 2) {
    tips.push(g("The copy clearly talks about the product.", "Copy saaf taur par product ki baat karti hai."));
    score += 0.12;
  } else score += 0.05;

  // Offer or price
  const offerClear = OFFER.test(all);
  if (offerClear) {
    tips.push(g("You give a price or offer, so people know what to expect.", "Aap ne price ya offer diya, is liye log jaante hain kya milega."));
    score += 0.12;
  } else {
    tips.push(f(`Add the price or the offer (${business.offer.en}).`, `Price ya offer likhein (${business.offer.ur}).`));
    score -= 0.05;
  }

  // Action words
  if (ACTION.some((w) => lower.includes(w))) {
    tips.push(g("You tell people what to do next.", "Aap logon ko batate hain aage kya karna hai."));
    score += 0.06;
  } else tips.push(f("Tell people what to do: order, register, message us.", "Logon ko batayein kya karna hai: order, register, message karein."));

  // Local businesses should name their area
  if (business.local) {
    const named = CITIES.some((ct) => ct.id !== "pk" && lower.includes(ct.id)) || /\b(f-10|gulshan|hall road|saddar|dha)\b/i.test(all);
    if (named) {
      tips.push(g("You name the city or area, which matters for a local business.", "Aap ne shehar ya ilaqa likha, jo local business ke liye ahem hai."));
      score += 0.06;
    } else tips.push(f("This is a local business. Mention the city or area you serve.", "Yeh local business hai. Apna shehar ya ilaqa likhein."));
  }

  // Shouting and spammy style
  const letters = all.replace(/[^A-Za-z]/g, "");
  const caps = letters.length ? all.replace(/[^A-Z]/g, "").length / letters.length : 0;
  const bangs = (all.match(/!/g) ?? []).length;
  const emoji = (all.match(/\p{Extended_Pictographic}/gu) ?? []).length;
  if (caps > 0.4 && letters.length > 15) {
    tips.push(f("Too many CAPITAL letters looks like shouting. Write normally.", "Bohat zyada CAPITAL letters cheekhne jaisa lagta hai. Aam tareeqe se likhein."));
    score -= 0.1;
  }
  if (bangs > 3) {
    tips.push(f("Use fewer exclamation marks.", "Kam exclamation marks use karein."));
    score -= 0.05;
  }
  if (emoji > 5) {
    tips.push(f("Too many emojis make the ad hard to read. Two or three is plenty.", "Bohat zyada emojis ad ko parhna mushkil banate hain. Do teen kaafi hain."));
    score -= 0.05;
  }

  // Risky promises (advertising rules)
  if (RISKY.some((w) => lower.includes(w))) {
    tips.push(f("Avoid promises like 'guaranteed' or 'cures'. Real platforms reject ads with such claims.", "'Guaranteed' ya 'cure' jaise waade na karein. Asli platforms aise ads reject kar dete hain."));
    score -= 0.3;
  }

  // Button
  if (cta && c.campaign.objective) {
    const fit = CTA_FIT[cta];
    const objOk = fit.objectives.includes(c.campaign.objective);
    const destOk = !c.adSet.destination || fit.destinations.includes(c.adSet.destination);
    if (objOk && destOk) tips.push(g("The button matches what you want people to do.", "Button us kaam se milta hai jo aap logon se chahte hain."));
    else tips.push(f("The button doesn't match your objective or destination. Pick one that says the next step.", "Button aap ke objective ya destination se nahi milta. Aisa button chunein jo agla qadam bataye."));
  }

  return { score: Math.max(0, Math.min(1, score)), tips, offerClear, relevance };
}
