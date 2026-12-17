// Profile completeness and Sathi's instant profile checks. Rules only (no AI, no cost):
// they run on every keystroke. The AI Sathi can give a deeper review on request.
import { isGibberish } from "@/lib/quality/gibberish";
import { getCategory, type Bi } from "@content/freelance";
import type { FlProfile } from "./model";

export type TipKind = "good" | "fix" | "idea";
export type Tip = { area: string; kind: TipKind; text: Bi };
export type Section = { id: string; label: Bi; points: number; max: number };
export type ProfileReport = { completeness: number; quality: number; sections: Section[]; tips: Tip[] };

const VAGUE = [
  "hardworking",
  "hard working",
  "hard-working",
  "dedicated",
  "passionate",
  "100% satisfaction",
  "best quality",
  "high quality work",
  "any kind of",
  "all kinds of",
  "all types of",
  "jack of all",
  "trustworthy",
  "honest",
  "reliable person",
  "quick learner",
];
const GENERIC_TITLES = ["freelancer", "graphic designer", "designer", "writer", "virtual assistant", "data entry", "student", "expert", "professional", "web developer", "video editor"];

const g = (area: string, en: string, ur: string): Tip => ({ area, kind: "good", text: { en, ur } });
const f = (area: string, en: string, ur: string): Tip => ({ area, kind: "fix", text: { en, ur } });
const idea = (area: string, en: string, ur: string): Tip => ({ area, kind: "idea", text: { en, ur } });

export const HAS_NUMBER = /\d/;
export const CTA = /(message me|send me|let'?s (talk|chat|discuss|work)|contact me|reach out|get in touch|invite me|book a call|happy to (chat|help|discuss))/i;

export function nicheWords(p: Pick<FlProfile, "category" | "subcategory">): string[] {
  const cat = getCategory(p.category);
  if (!cat) return [];
  const sub = cat.subcategories.find((s) => s.id === p.subcategory);
  const words = [...(sub ? sub.keywords : cat.subcategories.flatMap((s) => s.keywords)), ...cat.skills.map((s) => s.toLowerCase())];
  return Array.from(new Set(words));
}

export function checkProfile(p: FlProfile): ProfileReport {
  const tips: Tip[] = [];
  const sections: Section[] = [];
  const add = (id: string, en: string, ur: string, points: number, max: number) => sections.push({ id, label: { en, ur }, points: Math.max(0, Math.min(max, Math.round(points))), max });
  let quality = 50;

  // ---------------------------------------------------------------- basics
  add("photo", "Profile photo", "Profile photo", p.avatar.kind === "avatar" ? 5 : p.displayName ? 3 : 0, 5);
  add("name", "Name", "Naam", p.displayName.trim().length >= 3 ? 5 : 0, 5);
  if (p.avatar.kind === "initials") tips.push(idea("photo", "Clients trust profiles with a photo. Pick an avatar (on real platforms, use a clear, friendly photo of your face).", "Clients photo wale profiles par zyada bharosa karte hain. Avatar chunein (asal platforms par apni saaf, muskurati photo lagayein)."));

  // ---------------------------------------------------------------- title
  const title = p.title.trim();
  const tl = title.toLowerCase();
  const niche = nicheWords(p);
  if (!title) {
    add("title", "Professional title", "Professional title", 0, 10);
    tips.push(f("title", "Add a professional title. It's the first thing clients read in search results.", "Professional title likhein. Search results mein clients sab se pehle yahi parhte hain."));
    quality -= 10;
  } else {
    add("title", "Professional title", "Professional title", 10, 10);
    if (title.length < 20 || GENERIC_TITLES.includes(tl)) {
      tips.push(f("title", `"${title}" is too general. Say what you do and for whom, e.g. "Canva Designer for Cafés and Restaurants".`, `"${title}" bohat aam hai. Batayein kya karte hain aur kis ke liye, maslan "Canva Designer for Cafés and Restaurants".`));
      quality -= 8;
    } else if (title.split(/[|/,]/).length >= 4) {
      tips.push(f("title", "Your title lists many services. A focused title (one main service) ranks and converts better.", "Aap ke title mein bohat si services hain. Ek main service wala focused title behtar chalta hai."));
      quality -= 6;
    } else if (title === title.toUpperCase() && /[A-Z]/.test(title)) {
      tips.push(f("title", "Avoid writing the title in capital letters; it looks like shouting.", "Title capital letters mein na likhein; yeh cheekhne jaisa lagta hai."));
      quality -= 4;
    } else {
      const hits = niche.filter((w) => tl.includes(w));
      if (niche.length && hits.length === 0) {
        tips.push(f("title", "Your title doesn't mention your niche. Include the service clients search for.", "Title mein aap ka niche nahi. Woh service likhein jo clients search karte hain."));
        quality -= 5;
      } else {
        tips.push(g("title", "Your title is specific and names your service.", "Aap ka title wazeh hai aur service batata hai."));
        quality += 6;
      }
    }
    if (VAGUE.some((v) => tl.includes(v))) {
      tips.push(f("title", "Words like 'hardworking' or 'dedicated' don't help in a title. Use the service and the client type instead.", "'Hardworking' ya 'dedicated' jaise alfaaz title mein faida nahi dete. Service aur client ki qisam likhein."));
      quality -= 3;
    }
  }

  // ---------------------------------------------------------------- niche
  const cat = getCategory(p.category);
  add("niche", "Niche", "Niche", cat ? (p.subcategory ? 10 : 6) : 0, 10);
  if (!cat) {
    tips.push(f("niche", "Choose one main niche. Clients hire specialists, not people who do everything.", "Ek main niche chunein. Clients specialists ko hire karte hain, har kaam karne walon ko nahi."));
    quality -= 8;
  } else if (!p.subcategory) {
    tips.push(idea("niche", `Pick a specific service within ${cat.name.en} to sharpen your positioning.`, `${cat.name.ur} ke andar ek khaas service chunein taake positioning wazeh ho.`));
  }

  // ---------------------------------------------------------------- overview
  const ov = p.overview.trim();
  const ol = ov.toLowerCase();
  let ovPts = ov.length >= 300 ? 20 : ov.length >= 100 ? 14 : Math.round((ov.length / 100) * 10);
  if (ov && isGibberish(ov)) {
    ovPts = 0;
    quality -= 15;
    tips.push(f("overview", "Your overview doesn't look like real sentences. Write what you do for clients, in your own words.", "Aap ka overview asal jumle nahi lagta. Apne alfaz mein likhein ke clients ke liye kya karte hain."));
  }
  add("overview", "Overview", "Overview", ovPts, 20);
  if (!ov) {
    tips.push(f("overview", "Write your overview: what problem you solve, how you work, and proof (projects, tools, results).", "Overview likhein: aap kaunsa masla hal karte hain, kaise kaam karte hain, aur saboot (projects, tools, nataij)."));
    quality -= 12;
  } else {
    if (ov.length < 300) {
      tips.push(f("overview", `Your overview is ${ov.length} characters. Aim for 300 to 1,000: enough to show what you do and why clients should trust you.`, `Aap ka overview ${ov.length} characters hai. 300 se 1,000 rakhein: itna ke kaam aur bharosa dono wazeh hon.`));
      quality -= 5;
    }
    if (/^(hi|hello|hey|dear|assalam|aoa)\b|^(i am|i'm|my name is)\b/i.test(ov)) {
      tips.push(f("overview", "Clients see only the first two lines in search. Open with what you do for clients, not 'Hi, I am...'.", "Search mein clients sirf pehli do lines dekhte hain. 'Hi, I am...' ke bajaye shuru mein batayein aap clients ke liye kya karte hain."));
      quality -= 5;
    } else if (niche.length && niche.some((w) => ol.slice(0, 200).includes(w))) {
      tips.push(g("overview", "Your opening lines name your service, so clients get it at a glance.", "Aap ki pehli lines service batati hain, clients foran samajh jate hain."));
      quality += 4;
    }
    const vague = VAGUE.filter((v) => ol.includes(v));
    if (vague.length) {
      tips.push(f("overview", `Replace vague words (${vague.slice(0, 3).map((v) => `"${v}"`).join(", ")}) with proof: a project, a tool, a result.`, `Mubham alfaaz (${vague.slice(0, 3).map((v) => `"${v}"`).join(", ")}) ki jagah saboot dein: koi project, tool ya nateeja.`));
      quality -= 3 + vague.length;
    }
    if (ov.length >= 100 && !HAS_NUMBER.test(ov)) {
      tips.push(idea("overview", "Add a number clients can trust: projects done, followers grown, turnaround time, or years of experience.", "Koi number shamil karein: kitne projects, kitne followers barhaye, delivery time, ya tajurba."));
      quality -= 2;
    } else if (HAS_NUMBER.test(ov)) quality += 3;
    if (ov.length >= 100 && !CTA.test(ov)) {
      tips.push(idea("overview", "End with a clear next step, like 'Send me a message with your project details'.", "Aakhir mein agla qadam likhein, maslan 'Apne project ki tafseel ke saath message karein'."));
    }
    if (ov.length > 500 && !ov.includes("\n")) {
      tips.push(f("overview", "Break your overview into short paragraphs or bullet points; a wall of text is hard to read.", "Overview ko chhote paragraphs ya bullets mein todein; lamba text parhna mushkil hai."));
      quality -= 3;
    }
  }

  // ---------------------------------------------------------------- skills
  const sk = p.skills.length;
  add("skills", "Skills", "Skills", Math.min(10, sk * 2), 10);
  if (sk < 3) {
    tips.push(f("skills", "Add at least 3 to 5 skills. Clients filter by skills, so missing ones hide you from search.", "Kam az kam 3 se 5 skills shamil karein. Clients skills se filter karte hain."));
    quality -= 6;
  } else if (cat) {
    const match = p.skills.filter((s) => cat.skills.includes(s)).length;
    if (match === 0) {
      tips.push(f("skills", `None of your skills belong to ${cat.name.en}. Choose skills that match your niche.`, `Aap ki koi skill ${cat.name.ur} se nahi milti. Niche se milti skills chunein.`));
      quality -= 6;
    } else if (match >= 3) {
      tips.push(g("skills", "Your skills match your niche well.", "Aap ki skills niche se achhi tarah milti hain."));
      quality += 4;
    }
  }

  // ---------------------------------------------------------------- languages, rate, location
  const eng = p.languages.find((l) => l.name === "English");
  add("languages", "Languages", "Zubanein", p.languages.length ? 5 : 0, 5);
  if (!eng) tips.push(f("languages", "Add your English level. Most clients on these platforms work in English.", "Apna English level shamil karein. Zyada tar clients English mein kaam karte hain."));
  else if (eng.level === "basic") tips.push(idea("languages", "Clients usually look for at least conversational English. Practise writing proposals to build confidence.", "Clients aam tor par kam az kam conversational English chahte hain. Proposals likh kar practice karein."));

  add("rate", "Hourly rate", "Hourly rate", p.hourlyRate > 0 ? 5 : 0, 5);
  if (p.hourlyRate <= 0) tips.push(f("rate", "Set an hourly rate in USD. It tells clients your level.", "USD mein hourly rate rakhein. Yeh clients ko aap ka level batata hai."));
  else {
    const band = p.experience === "entry" ? [4, 15] : p.experience === "intermediate" ? [10, 35] : [25, 120];
    if (p.hourlyRate < band[0]) {
      tips.push(f("rate", `$${p.hourlyRate}/hr is below the usual range for ${p.experience} freelancers ($${band[0]} to $${band[1]}). Very low rates can make clients doubt quality.`, `$${p.hourlyRate}/hr ${p.experience} freelancers ki aam range ($${band[0]} se $${band[1]}) se kam hai. Bohat kam rate se clients quality par shak karte hain.`));
      quality -= 3;
    } else if (p.hourlyRate > band[1]) {
      tips.push(f("rate", `$${p.hourlyRate}/hr is high for an ${p.experience} profile. Either raise your experience proof or start closer to $${band[1]}.`, `$${p.hourlyRate}/hr ${p.experience} profile ke liye zyada hai. Ya tajurbe ka saboot barhayein ya $${band[1]} ke qareeb se shuru karein.`));
      quality -= 3;
    } else tips.push(g("rate", "Your rate fits your experience level.", "Aap ka rate aap ke tajurbe se milta hai."));
  }
  add("location", "Location", "Location", p.city ? 5 : 0, 5);
  if (!p.city) tips.push(f("location", "Add your city. Some clients prefer freelancers in their time zone or country.", "Apna shehar likhein. Kuch clients apne time zone ya mulk ke freelancers pasand karte hain."));

  // ---------------------------------------------------------------- portfolio
  const pf = p.portfolio;
  add("portfolio", "Portfolio", "Portfolio", pf.length >= 2 ? 20 : pf.length === 1 ? 12 : 0, 20);
  if (pf.length === 0) {
    tips.push(f("portfolio", "Add 2 or 3 portfolio projects. Even practice projects show clients how you work.", "2 ya 3 portfolio projects shamil karein. Practice projects bhi clients ko aap ka kaam dikhate hain."));
    quality -= 10;
  } else {
    const thin = pf.filter((x) => x.description.length < 80);
    if (thin.length) tips.push(f("portfolio", `Describe ${thin.length === 1 ? `"${thin[0].title || "your project"}"` : `${thin.length} projects`} better: the client's problem, what you did, and the result.`, `${thin.length === 1 ? `"${thin[0].title || "project"}"` : `${thin.length} projects`} ki tafseel behtar likhein: client ka masla, aap ne kya kiya, aur nateeja.`));
    const noImg = pf.filter((x) => !x.artId);
    if (noImg.length) tips.push(f("portfolio", "Every portfolio project needs an image. Projects without images get skipped.", "Har portfolio project ki image honi chahiye. Image ke baghair projects nazar andaz hote hain."));
    if (cat && pf.every((x) => x.category && x.category !== cat.id)) {
      tips.push(f("portfolio", `None of your projects are in ${cat.name.en}. Add one that matches the work you want.`, `Aap ka koi project ${cat.name.ur} mein nahi. Jo kaam chahte hain us se milta project shamil karein.`));
      quality -= 4;
    } else if (!thin.length && !noImg.length) {
      tips.push(g("portfolio", "Your portfolio projects are clear and illustrated.", "Aap ke portfolio projects wazeh aur image ke saath hain."));
      quality += 5;
    }
  }

  // ---------------------------------------------------------------- education
  add("education", "Education or certificates", "Taleem ya certificates", p.education.length || p.certifications.length ? 5 : 0, 5);
  if (!p.education.length && !p.certifications.length) tips.push(idea("education", "Add your degree or a course certificate (for example, your SkillSathi course).", "Apni degree ya course certificate shamil karein (maslan SkillSathi course)."));

  const completeness = sections.reduce((a, s) => a + s.points, 0);
  quality = Math.round(Math.max(0, Math.min(100, quality + (completeness - 50) * 0.5)));
  return { completeness, quality, sections, tips };
}
