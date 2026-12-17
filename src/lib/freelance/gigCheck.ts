// Gig checks: what blocks publishing (errors) and Sathi's instant tips, by rules (no AI).
import { getArt, getCategory, getSubcategory, type Bi } from "@content/freelance";
import { isGibberish } from "@/lib/quality/gibberish";
import { LIMITS, PACKAGE_IDS, type FlGig, type PackageId } from "./model";
import type { Tip } from "./profileCheck";

export type GigStep = "overview" | "pricing" | "gallery" | "extras" | "publish";
export const GIG_STEPS: GigStep[] = ["overview", "pricing", "gallery", "extras", "publish"];
export type GigIssue = { step: GigStep; field: string; text: Bi };
export type GigReport = { errors: GigIssue[]; tips: (Tip & { step: GigStep })[]; score: number; parts: Record<"title" | "description" | "pricing" | "gallery" | "extras", number> };

const CONTACT = /(@[a-z0-9-]+\.[a-z]{2,}|https?:\/\/|www\.|whats\s?app|\+?92\s?3\d{2}|03\d{2}[\s-]?\d{7}|skype|telegram)/i;
const HYPE = ["best", "cheapest", "cheap", "top quality", "no.1", "number 1", "guaranteed", "100%"];

const e = (step: GigStep, field: string, en: string, ur: string): GigIssue => ({ step, field, text: { en, ur } });

export function checkGig(gig: FlGig): GigReport {
  const errors: GigIssue[] = [];
  const tips: (Tip & { step: GigStep })[] = [];
  const tip = (step: GigStep, area: string, kind: Tip["kind"], en: string, ur: string) => tips.push({ step, area, kind, text: { en, ur } });
  const sub = getSubcategory(gig.category, gig.subcategory);
  const cat = getCategory(gig.category);
  const kw = sub?.keywords ?? [];

  // ---------------------------------------------------------------- overview
  const title = gig.title.trim();
  const tl = title.toLowerCase();
  let titleScore = 0;
  if (title.length < LIMITS.gigTitleMin) errors.push(e("overview", "title", `Write a gig title of at least ${LIMITS.gigTitleMin} characters.`, `Kam az kam ${LIMITS.gigTitleMin} characters ka gig title likhein.`));
  else {
    titleScore = 50;
    if (/^i will\b/i.test(title)) {
      titleScore += 15;
      tip("overview", "title", "good", "Starting with 'I will' matches how buyers read gig titles.", "'I will' se shuru karna buyers ke parhne ke andaz se milta hai.");
    } else tip("overview", "title", "fix", "Gig titles usually start with 'I will', e.g. 'I will design 10 Instagram posts for your café'.", "Gig titles aam tor par 'I will' se shuru hote hain, maslan 'I will design 10 Instagram posts for your café'.");
    if (kw.length && kw.some((k) => tl.includes(k))) titleScore += 20;
    else if (sub) tip("overview", "title", "fix", `Include a word buyers search for, like "${kw[0]}" or "${kw[1] ?? kw[0]}".`, `Woh lafz shamil karein jo buyers search karte hain, jaise "${kw[0]}" ya "${kw[1] ?? kw[0]}".`);
    if (title.length >= 35 && title.length <= 75) titleScore += 15;
    else tip("overview", "title", "idea", "Titles of about 40 to 70 characters are clear without being cut off.", "Taqreeban 40 se 70 characters ke titles wazeh rehte hain aur katte nahi.");
    const hype = HYPE.filter((h) => tl.includes(h));
    if (hype.length) {
      titleScore -= 15;
      tip("overview", "title", "fix", `Avoid hype like "${hype[0]}". Buyers trust specific promises (what you'll deliver) more.`, `"${hype[0]}" jaisi bari baatein na likhein. Buyers wazeh wade (kya deliver karenge) par zyada bharosa karte hain.`);
    }
    if (title === title.toUpperCase() && /[A-Z]/.test(title)) {
      titleScore -= 15;
      tip("overview", "title", "fix", "Don't write the title in capital letters.", "Title capital letters mein na likhein.");
    }
  }
  if (!gig.category || !gig.subcategory) errors.push(e("overview", "category", "Choose a category and subcategory.", "Category aur subcategory chunein."));
  if (gig.tags.length < 3) errors.push(e("overview", "tags", "Add at least 3 search tags (up to 5).", "Kam az kam 3 search tags shamil karein (5 tak)."));
  else if (kw.length) {
    const relevant = gig.tags.filter((t) => kw.some((k) => t.includes(k) || k.includes(t)));
    if (relevant.length < 2) tip("overview", "tags", "fix", "Most of your tags don't match your service. Use phrases buyers type, like the ideas shown.", "Zyada tar tags aap ki service se nahi milte. Woh alfaaz use karein jo buyers type karte hain.");
    else tip("overview", "tags", "good", "Your tags match what buyers search for.", "Aap ke tags buyers ki search se milte hain.");
  }

  const desc = gig.description.trim();
  const dl = desc.toLowerCase();
  let descScore = 0;
  if (desc.length < LIMITS.gigDescMin) errors.push(e("overview", "description", `Write a description of at least ${LIMITS.gigDescMin} characters.`, `Kam az kam ${LIMITS.gigDescMin} characters ki description likhein.`));
  else {
    descScore = 40;
    if (desc.length >= 400) descScore += 10;
    else tip("overview", "description", "idea", "Most good gig descriptions are 400 to 1,200 characters: what you offer, what's included, why you, and what you need from the buyer.", "Achhi gig descriptions aam tor par 400 se 1,200 characters ki hoti hain: kya offer hai, kya shamil hai, aap kyun, aur buyer se kya chahiye.");
    if (/\n\s*([-•*✓✔]|\d+[.)])/.test(desc)) {
      descScore += 15;
      tip("overview", "description", "good", "Your bullet points make the description easy to scan.", "Bullet points se description parhna asaan hai.");
    } else tip("overview", "description", "fix", "Use a short bullet list for what's included. Buyers scan, they don't read every word.", "Jo shamil hai us ki chhoti bullet list banayein. Buyers scan karte hain, har lafz nahi parhte.");
    if (/(why (choose|work with) me|why me|experience|i have (done|worked|designed|written|built))/i.test(desc)) descScore += 10;
    else tip("overview", "description", "idea", "Add a line on why buyers should choose you: experience, a result, or how you work.", "Ek line likhein ke buyers aap ko kyun chunein: tajurba, nateeja, ya kaam ka tareeqa.");
    if (/(message me|contact me|send me|before (you )?order|let'?s (talk|chat|discuss))/i.test(desc)) descScore += 10;
    else tip("overview", "description", "idea", "End with a call to action, such as 'Message me before ordering so we can discuss your brand'.", "Aakhir mein call to action likhein, jaise 'Order se pehle message karein taake brand par baat ho sake'.");
    if (kw.some((k) => dl.includes(k))) descScore += 15;
    if (CONTACT.test(desc)) {
      errors.push(e("overview", "description", "Remove phone numbers, emails, links or WhatsApp from the description. Platforms don't allow contact details outside their chat.", "Description se phone number, email, links ya WhatsApp hatayein. Platforms chat se bahar rabte ki ijazat nahi dete."));
      descScore -= 30;
    }
  }

  // ---------------------------------------------------------------- pricing
  let priceScore = 0;
  const pk = gig.packages;
  for (const id of PACKAGE_IDS) {
    const p = pk[id];
    const label = { basic: "Basic", standard: "Standard", premium: "Premium" }[id];
    if (!p.name.trim()) errors.push(e("pricing", `${id}.name`, `Give the ${label} package a name.`, `${label} package ka naam rakhein.`));
    if (p.description.trim().length < 10) errors.push(e("pricing", `${id}.description`, `Describe what the ${label} package includes.`, `${label} package mein kya shamil hai, likhein.`));
    if (p.price < LIMITS.priceMin) errors.push(e("pricing", `${id}.price`, `Set a ${label} price of at least $${LIMITS.priceMin}.`, `${label} ki price kam az kam $${LIMITS.priceMin} rakhein.`));
  }
  const filled = PACKAGE_IDS.every((id) => pk[id].price >= LIMITS.priceMin);
  if (filled) {
    if (!(pk.basic.price < pk.standard.price && pk.standard.price < pk.premium.price)) {
      errors.push(e("pricing", "ladder", "Prices must go up from Basic to Standard to Premium.", "Prices Basic se Standard se Premium tak barhni chahiye."));
    } else {
      priceScore = 40;
      const r1 = pk.standard.price / pk.basic.price;
      const r2 = pk.premium.price / pk.standard.price;
      if (r1 < 1.3 || r2 < 1.3) tip("pricing", "ladder", "fix", "Your packages are priced very close together. Make each step a clear upgrade, usually 1.5x to 3x the previous one.", "Aap ke packages ki prices bohat qareeb hain. Har package wazeh upgrade ho, aam tor par pichle se 1.5x se 3x.");
      else if (r1 > 5 || r2 > 5) tip("pricing", "ladder", "fix", "There's a very big jump between packages. Buyers may not see why the higher package costs so much more.", "Packages ke darmiyan bohat bara farq hai. Buyers ko samajh nahi aayega ke bara package itna mehnga kyun hai.");
      else {
        priceScore += 20;
        tip("pricing", "ladder", "good", "Your package prices step up clearly.", "Aap ke packages ki prices wazeh tor par barhti hain.");
      }
      if (sub) {
        const [bmin, bmax] = sub.priceGuide.basic;
        if (pk.basic.price < bmin) tip("pricing", "basic", "fix", `A $${pk.basic.price} Basic package is below what new sellers usually charge for ${sub.name.en} ($${bmin} to $${bmax}). Remember the platform keeps about 20%.`, `$${pk.basic.price} ka Basic package ${sub.name.ur} ke naye sellers ki aam price ($${bmin} se $${bmax}) se kam hai. Yaad rahe platform taqreeban 20% rakhta hai.`);
        else if (pk.basic.price > bmax * 1.5) tip("pricing", "basic", "fix", `$${pk.basic.price} is high for a new seller's Basic package in ${sub.name.en}. Start nearer $${bmin} to $${bmax} and raise prices after your first reviews.`, `${sub.name.ur} mein naye seller ke Basic ke liye $${pk.basic.price} zyada hai. $${bmin} se $${bmax} ke qareeb se shuru karein aur reviews ke baad barhayein.`);
        else {
          priceScore += 15;
          tip("pricing", "basic", "good", `Your Basic price fits the usual range for ${sub.name.en}.`, `Aap ki Basic price ${sub.name.ur} ki aam range mein hai.`);
        }
      }
    }
  }
  const fb = pk.basic.features.length;
  const fs = pk.standard.features.length;
  const fp = pk.premium.features.length;
  if (fb + fs + fp > 0) {
    if (fs < fb || fp < fs) tip("pricing", "features", "fix", "Higher packages should include everything in the lower ones, plus more.", "Bare packages mein chhote packages ki har cheez aur us se zyada honi chahiye.");
    else if (fb === fs && fs === fp && pk.basic.features.join() === pk.premium.features.join()) tip("pricing", "features", "fix", "All three packages include the same things. Add extras (more designs, source files, faster delivery) to the higher ones.", "Teeno packages mein ek jaisi cheezein hain. Bare packages mein extras (zyada designs, source files, jaldi delivery) shamil karein.");
    else priceScore += 15;
  } else tip("pricing", "features", "idea", "Tick what each package includes so buyers can compare them at a glance.", "Har package mein jo shamil hai tick karein taake buyers foran muqabla kar saken.");
  if (pk.premium.revisions < pk.basic.revisions) tip("pricing", "revisions", "fix", "Premium usually includes at least as many revisions as Basic.", "Premium mein aam tor par Basic jitni ya zyada revisions hoti hain.");
  if (pk.basic.revisions === 11) tip("pricing", "revisions", "idea", "Unlimited revisions on Basic can lead to endless changes. Many sellers offer 1 or 2 on Basic.", "Basic par unlimited revisions se kabhi khatam na hone wali tabdeeliyan ho sakti hain. Aksar sellers Basic par 1 ya 2 dete hain.");
  const names = PACKAGE_IDS.map((id) => pk[id].name.trim().toLowerCase());
  if (names.every((n, i) => n === PACKAGE_IDS[i])) tip("pricing", "names", "idea", "Package names like 'Starter', 'Growth' and 'Complete Brand' tell buyers more than Basic, Standard, Premium.", "'Starter', 'Growth' aur 'Complete Brand' jaise naam Basic, Standard, Premium se zyada batate hain.");

  // ---------------------------------------------------------------- gallery
  let galleryScore = 0;
  if (gig.gallery.length === 0) errors.push(e("gallery", "gallery", "Add at least one gallery image.", "Kam az kam ek gallery image shamil karein."));
  else {
    galleryScore = gig.gallery.length >= 3 ? 70 : gig.gallery.length === 2 ? 55 : 40;
    if (gig.gallery.length < 3) tip("gallery", "gallery", "idea", "Use all 3 image slots. Gigs with a full gallery look more established.", "Teeno image slots use karein. Poori gallery wali gigs zyada mazboot lagti hain.");
    const off = gig.gallery.filter((a) => cat && getArt(a)?.category !== cat.id);
    if (off.length) tip("gallery", "gallery", "fix", "Some images show a different kind of work. Every image should show the service in this gig.", "Kuch images doosri qisam ka kaam dikhati hain. Har image isi gig ki service dikhaye.");
    else {
      galleryScore += 30;
      tip("gallery", "gallery", "good", "Your images match your service.", "Aap ki images aap ki service se milti hain.");
    }
  }

  // ---------------------------------------------------------------- extras
  let extrasScore = 0;
  if (gig.requirements.length === 0) errors.push(e("extras", "requirements", "Add at least one question for buyers to answer before you start.", "Kaam shuru karne se pehle buyer ke liye kam az kam ek sawal likhein."));
  else extrasScore += gig.requirements.length >= 2 ? 40 : 25;
  if (gig.requirements.length === 1) tip("extras", "requirements", "idea", "Ask 2 or 3 specific questions (brand colours, examples they like, deadline) so you can start without back-and-forth.", "2 ya 3 khaas sawal poochein (brand colours, pasandeeda examples, deadline) taake baar baar poochna na pare.");
  const goodFaqs = gig.faqs.filter((f) => f.q.trim() && f.a.trim().length >= 30);
  if (gig.faqs.some((f) => !f.q.trim() || !f.a.trim())) errors.push(e("extras", "faqs", "Each FAQ needs both a question and an answer.", "Har FAQ ka sawal aur jawab dono chahiye."));
  if (goodFaqs.length >= 3) {
    extrasScore += 60;
    tip("extras", "faqs", "good", "Your FAQs answer common buyer questions before they ask.", "Aap ke FAQs buyers ke aam sawalon ka pehle se jawab dete hain.");
  } else {
    extrasScore += goodFaqs.length * 15;
    tip("extras", "faqs", "idea", "Add 3 or more FAQs: revisions, what you need from the buyer, file types, and rush delivery.", "3 ya zyada FAQs likhein: revisions, buyer se kya chahiye, file types, aur jaldi delivery.");
  }

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const parts = { title: clamp(titleScore), description: clamp(descScore), pricing: clamp(priceScore), gallery: clamp(galleryScore), extras: clamp(extrasScore) };
  const score = clamp(parts.title * 0.2 + parts.description * 0.25 + parts.pricing * 0.25 + parts.gallery * 0.15 + parts.extras * 0.15);
  // Random letters can't be published, whatever the length rules say.
  const odd = (step: GigStep, field: string, text: string, en: string, ur: string) => text.trim() && isGibberish(text) && errors.push(e(step, field, `${en} doesn't look like real text. Write it the way a buyer would read it.`, `${ur} asal text nahi lagta. Aise likhein jaise buyer parhega.`));
  odd("overview", "title", gig.title, "Your gig title", "Aap ka gig title");
  odd("overview", "description", gig.description, "Your gig description", "Aap ki gig description");
  for (const id of PACKAGE_IDS) odd("pricing", `${id}.description`, gig.packages[id].description, `Your ${id} package description`, `Aap ki ${id} package description`);
  gig.faqs.forEach((x) => odd("extras", "faqs", `${x.q} ${x.a}`, "One of your FAQs", "Aap ka ek FAQ"));
  return { errors, tips, score, parts };
}

export function stepErrors(r: GigReport, step: GigStep) {
  return r.errors.filter((x) => x.step === step);
}

export function startingPrice(gig: FlGig): number {
  return gig.packages.basic.price;
}

export const PACKAGE_LABEL: Record<PackageId, Bi> = {
  basic: { en: "Basic", ur: "Basic" },
  standard: { en: "Standard", ur: "Standard" },
  premium: { en: "Premium", ur: "Premium" },
};
