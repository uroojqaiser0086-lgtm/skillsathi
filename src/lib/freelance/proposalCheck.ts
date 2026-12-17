// Proposal scoring by rules, against the ACTUAL job post and the learner's profile.
// It runs live while the learner writes (free, instant) and again on the server when the
// proposal is submitted; the server's numbers are the ones saved and used for the outcome.
// Sathi's AI review (on request) adds written feedback on top of these scores.
import { ART, getArt, type Bi, type FlJob } from "@content/freelance";
import { isGibberish } from "@/lib/quality/gibberish";
import { LIMITS, TIMELINES, type FlProfile, type FlProposalInput } from "./model";

export type CriterionId = "relevance" | "requirements" | "personalisation" | "tone" | "clarity" | "experience" | "pricing";
export type Criterion = { id: CriterionId; label: Bi; weight: number; score: number; notes: { kind: "good" | "fix"; text: Bi }[] };
export type ProposalReport = {
  total: number;
  criteria: Criterion[];
  covered: string[]; // mustAddress ids
  missing: string[];
  wordCount: number;
  errors: Bi[]; // block submission
};

export const SERVICE_FEE = 0.1; // simulated platform fee shown on the bid screen

const GENERIC_OPENERS = /^(dear (sir|madam|sir\/madam|hiring manager|client)|to whom it may concern|respected sir|hello sir|hi sir)/i;
const TEMPLATE = [
  "i have read your job description",
  "i have gone through your job",
  "i am the best fit",
  "i am the perfect candidate",
  "i can do this job",
  "i am interested in your job",
  "i am expert in",
  "i will do it",
  "kindly",
  "do the needful",
];
const SLANG = [" plz", " pls", " u ", " ur ", " bro", " sir g", " thx", " gonna", " wanna"];
const BEGGING = ["give me a chance", "give me chance", "i need this job", "my first job", "please hire me", "work for free", "i really need", "begging"];
const EMOJI = /\p{Extended_Pictographic}/gu;

function words(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

export function proposalBudgetNote(job: FlJob): string {
  return job.type === "fixed" ? `$${job.budget[0]} fixed price` : `$${job.budget[0]} to $${job.budget[1]} per hour`;
}

export function checkProposal(p: FlProposalInput, job: FlJob, profile: FlProfile): ProposalReport {
  const cover = p.coverLetter.trim();
  const lower = " " + cover.toLowerCase().replace(/\s+/g, " ") + " ";
  const answers = p.answers.map((a) => a.trim());
  const all = (lower + " " + answers.join(" ").toLowerCase()).replace(/\s+/g, " ");
  const wc = words(cover);
  const errors: Bi[] = [];
  const crit: Criterion[] = [];
  const g = (en: string, ur: string) => ({ kind: "good" as const, text: { en, ur } });
  const f = (en: string, ur: string) => ({ kind: "fix" as const, text: { en, ur } });

  if (cover.length < LIMITS.coverMin) errors.push({ en: `Write a cover letter of at least ${LIMITS.coverMin} characters.`, ur: `Kam az kam ${LIMITS.coverMin} characters ka cover letter likhein.` });
  if (p.bid <= 0) errors.push({ en: job.type === "fixed" ? "Enter your bid for the project." : "Enter your hourly rate.", ur: job.type === "fixed" ? "Project ke liye apni bid likhein." : "Apna hourly rate likhein." });
  if (job.type === "fixed" && !p.timeline) errors.push({ en: "Choose how long the project will take.", ur: "Batayein project kitna waqt lega." });
  if (answers.some((a) => !a)) errors.push({ en: "Answer every screening question.", ur: "Har screening sawal ka jawab dein." });

  if (cover && isGibberish(cover)) errors.push({ en: "Your cover letter doesn't look like real sentences. Write what you would do for this client, in your own words.", ur: "Aap ka cover letter asal jumle nahi lagta. Apne alfaz mein likhein ke is client ke liye kya karenge." });
  if (answers.some((a) => a && isGibberish(a))) errors.push({ en: "One of your screening answers doesn't look like a real answer. Answer the client's question in real words.", ur: "Aap ka ek screening jawab asal jawab nahi lagta. Client ke sawal ka jawab asal alfaz mein dein." });

  // 1. Relevance to the job post
  const kwHits = job.keywords.filter((k) => all.includes(k));
  const need = Math.min(9, Math.ceil(job.keywords.length * 0.6));
  const relevance = Math.min(100, Math.round((kwHits.length / need) * 100));
  crit.push({
    id: "relevance",
    label: { en: "Relevance to the job", ur: "Job se talluq" },
    weight: 15,
    score: relevance,
    notes:
      relevance >= 70
        ? [g(`You use the client's own terms (${kwHits.slice(0, 4).join(", ")}).`, `Aap client ke apne alfaaz use karte hain (${kwHits.slice(0, 4).join(", ")}).`)]
        : [f(`Your proposal reads as general. Talk about this job's specifics, like ${job.keywords.filter((k) => !kwHits.includes(k)).slice(0, 3).join(", ")}.`, `Aap ka proposal aam lagta hai. Is job ki khaas baaton ka zikr karein, jaise ${job.keywords.filter((k) => !kwHits.includes(k)).slice(0, 3).join(", ")}.`)],
  });

  // 2. Understanding of the client's requirements (+ screening answers)
  const covered = job.mustAddress.filter((m) => m.terms.some((t) => all.includes(t))).map((m) => m.id);
  const missing = job.mustAddress.filter((m) => !covered.includes(m.id));
  const coverage = covered.length / Math.max(1, job.mustAddress.length);
  const answerQuality = answers.length ? answers.filter((a) => words(a) >= 12).length / answers.length : 1;
  const reqScore = Math.round(100 * (0.75 * coverage + 0.25 * answerQuality));
  const reqNotes = [];
  if (covered.length) reqNotes.push(g(`You address: ${job.mustAddress.filter((m) => covered.includes(m.id)).map((m) => m.label.en.toLowerCase()).join("; ")}.`, `Aap ne yeh baatein ki hain: ${job.mustAddress.filter((m) => covered.includes(m.id)).map((m) => m.label.ur.toLowerCase()).join("; ")}.`));
  if (missing.length) reqNotes.push(f(`The client also asked about: ${missing.map((m) => m.label.en.toLowerCase()).join("; ")}.`, `Client ne yeh bhi poocha tha: ${missing.map((m) => m.label.ur.toLowerCase()).join("; ")}.`));
  if (answers.length && answerQuality < 1) reqNotes.push(f("Some screening answers are very short. Clients read them closely; give a real example.", "Kuch screening jawab bohat chhote hain. Clients inhein ghaur se parhte hain; asal misaal dein."));
  crit.push({ id: "requirements", label: { en: "Understands the requirements", ur: "Zaroorat ki samajh" }, weight: 20, score: reqScore, notes: reqNotes });

  // 3. Personalisation
  let pers = 35;
  const persNotes = [];
  const firstName = job.client.name.split(" ")[0].toLowerCase();
  const company = job.client.company.toLowerCase();
  const namesClient = lower.includes(firstName) || lower.includes(company) || lower.includes(company.split(" ")[0]);
  if (namesClient) {
    pers += 25;
    persNotes.push(g(`You mention ${job.client.company} or ${job.client.name.split(" ")[0]} by name.`, `Aap ne ${job.client.company} ya ${job.client.name.split(" ")[0]} ka naam liya.`));
  } else persNotes.push(f(`Use the client's name or company (${job.client.company}) so it's clear this isn't a copy-paste proposal.`, `Client ka naam ya company (${job.client.company}) likhein taake wazeh ho ke yeh copy-paste nahi.`));
  const firstLine = cover.split(/\n|(?<=[.!?])\s/)[0] ?? "";
  const fl = firstLine.toLowerCase();
  const specificTerms = job.mustAddress.flatMap((m) => m.terms).filter((t) => t.length > 3);
  const aboutClient = fl.includes(firstName) || fl.includes(company.split(" ")[0]) || specificTerms.some((t) => fl.includes(t));
  if (GENERIC_OPENERS.test(cover)) {
    pers -= 20;
    persNotes.push(f(`Openers like "${firstLine.slice(0, 30)}" look like a template. Start with the client's goal or problem.`, `"${firstLine.slice(0, 30)}" jaisi shuruaat template lagti hai. Client ke maqsad ya masle se shuru karein.`));
  } else if (/^((hi|hello|hey|salam|assalam[a-z ]*)[,!. ]+)?(my name is|i am|i'm|this is)\b/i.test(cover) || !aboutClient) {
    pers -= 8;
    persNotes.push(f("Your first line is about you. Clients see only the first two lines in their list, so open with their project.", "Pehli line aap ke baare mein hai. Clients list mein sirf pehli do lines dekhte hain, is liye un ke project se shuru karein."));
  } else {
    pers += 20;
    persNotes.push(g("Your opening line is about the client's project, not about you.", "Aap ki pehli line client ke project ke baare mein hai, aap ke baare mein nahi."));
  }
  const template = TEMPLATE.filter((t) => lower.includes(t));
  if (template.length) {
    pers -= 10 * template.length;
    persNotes.push(f(`Phrases like "${template[0]}" appear in thousands of proposals. Replace them with a specific detail from this job.`, `"${template[0]}" jaise jumle hazaron proposals mein hote hain. In ki jagah is job ki koi khaas baat likhein.`));
  }
  const specific = [job.client.city.toLowerCase(), job.client.industry.toLowerCase().split(" ")[0], ...job.mustAddress.flatMap((m) => m.terms.slice(0, 1))].filter((t) => t.length > 2 && lower.includes(t)).length;
  pers += Math.min(20, specific * 7);
  crit.push({ id: "personalisation", label: { en: "Personalisation", ur: "Personalisation" }, weight: 15, score: Math.max(0, Math.min(100, pers)), notes: persNotes });

  // 4. Professional tone
  let tone = 100;
  const toneNotes = [];
  const slang = SLANG.filter((s) => lower.includes(s));
  if (slang.length) {
    tone -= 20;
    toneNotes.push(f(`Avoid text-speak like "${slang[0].trim()}". Write full words.`, `"${slang[0].trim()}" jaisi short likhai se bachein. Poore alfaaz likhein.`));
  }
  const beg = BEGGING.filter((b) => lower.includes(b));
  if (beg.length) {
    tone -= 30;
    toneNotes.push(f(`"${beg[0]}" sounds like begging. Show what you'll deliver instead; confidence wins clients.`, `"${beg[0]}" minnat jaisa lagta hai. Is ke bajaye batayein kya deliver karenge; aitmaad clients jeetta hai.`));
  }
  const bangs = (cover.match(/!/g) ?? []).length;
  if (bangs > 2) {
    tone -= 10;
    toneNotes.push(f("Use fewer exclamation marks; one is plenty in a proposal.", "Kam exclamation marks use karein; proposal mein ek kaafi hai."));
  }
  const caps = (cover.match(/\b[A-Z]{4,}\b/g) ?? []).filter((w) => !["HTML", "SEO", "ROAS", "CAPI", "XLOOKUP", "UAE", "USA", "PDF", "HUBSPOT"].includes(w));
  if (caps.length > 1) {
    tone -= 10;
    toneNotes.push(f("Words in capitals read like shouting. Use normal case.", "Capital alfaaz cheekhne jaise lagte hain. Aam likhai use karein."));
  }
  if ((cover.match(EMOJI) ?? []).length > 1) {
    tone -= 10;
    toneNotes.push(f("Keep emojis out of proposals to most clients.", "Zyada tar clients ke proposals mein emojis na dalein."));
  }
  if (!toneNotes.length && wc > 40) toneNotes.push(g("Your tone is professional and confident.", "Aap ka lehja professional aur pur-aitmaad hai."));
  crit.push({ id: "tone", label: { en: "Professional tone", ur: "Professional lehja" }, weight: 10, score: Math.max(0, tone), notes: toneNotes });

  // 5. Clarity and structure
  let clarity = 40;
  const clarNotes = [];
  if (wc < 80) clarNotes.push(f(`${wc} words is too short to show you understand the job. Aim for 120 to 300.`, `${wc} alfaaz job ki samajh dikhane ke liye kam hain. 120 se 300 rakhein.`));
  else if (wc > 400) {
    clarity -= 10;
    clarNotes.push(f(`${wc} words is long. Busy clients skim; cut it to under 300.`, `${wc} alfaaz lamba hai. Masroof clients sarsari parhte hain; 300 se kam karein.`));
  } else {
    clarity += 20;
    clarNotes.push(g(`${wc} words: a good length.`, `${wc} alfaaz: munasib lambai.`));
  }
  const paras = cover.split(/\n\s*\n|\n(?=\s*[-•*\d])/).filter((x) => x.trim()).length;
  if (paras >= 3) clarity += 15;
  else if (wc > 120) clarNotes.push(f("Split your proposal into short paragraphs: their goal, your plan, your proof, next step.", "Proposal ko chhote paragraphs mein todein: un ka maqsad, aap ka plan, saboot, agla qadam."));
  if (/(first|then|step|week 1|day 1|phase|\n\s*[-•*]|\n\s*\d[.)])/i.test(cover)) {
    clarity += 15;
    clarNotes.push(g("You lay out a plan, so the client can picture working with you.", "Aap ne plan bataya hai, client aap ke saath kaam ka andaza laga sakta hai."));
  } else clarNotes.push(f("Show a short plan: what you'd do first and what they'll get.", "Chhota plan dikhayein: pehle kya karenge aur client ko kya milega."));
  if (/\?/.test(cover) || /(call|chat|discuss|talk|share|send me|let me know)/i.test(cover)) clarity += 10;
  else clarNotes.push(f("End with a question or next step, e.g. 'Could you share your current posts so I can suggest a first week plan?'", "Aakhir mein sawal ya agla qadam likhein, maslan 'Kya aap apni maujooda posts share kar sakte hain?'"));
  crit.push({ id: "clarity", label: { en: "Clarity and structure", ur: "Wazahat aur tarteeb" }, weight: 15, score: Math.max(0, Math.min(100, clarity)), notes: clarNotes });

  // 6. Relevant experience and portfolio
  let exp = 20;
  const expNotes = [];
  const attached = p.portfolioIds.map((id) => profile.portfolio.find((x) => x.id === id)).filter(Boolean) as FlProfile["portfolio"];
  const relevantAttach = attached.filter((x) => x.category === job.category || x.skills.some((s) => job.skills.includes(s)) || (getArt(x.artId)?.category === job.category));
  if (attached.length === 0) expNotes.push(f(profile.portfolio.length ? "Attach the portfolio projects closest to this job." : "Add portfolio projects to your profile, then attach the most relevant ones here.", profile.portfolio.length ? "Is job se sab se mutaliqa portfolio projects attach karein." : "Profile mein portfolio projects shamil karein, phir yahan mutaliqa attach karein."));
  else if (relevantAttach.length) {
    exp += 35;
    expNotes.push(g(`"${relevantAttach[0].title}" is relevant to this job.`, `"${relevantAttach[0].title}" is job se mutaliq hai.`));
  } else {
    exp += 10;
    expNotes.push(f("The projects you attached aren't the same kind of work. Attach something closer, or explain how it relates.", "Jo projects attach kiye woh is qisam ka kaam nahi. Qareeb tar project attach karein ya talluq samjhayein."));
  }
  const skillMatch = profile.skills.filter((s) => job.skills.includes(s));
  if (skillMatch.length >= 2) {
    exp += 20;
    expNotes.push(g(`Your profile skills match the job (${skillMatch.slice(0, 3).join(", ")}).`, `Aap ki profile skills job se milti hain (${skillMatch.slice(0, 3).join(", ")}).`));
  } else expNotes.push(f(`Your profile lists few of the skills this client wants (${job.skills.slice(0, 3).join(", ")}).`, `Aap ki profile mein client ki chahi gayi skills kam hain (${job.skills.slice(0, 3).join(", ")}).`));
  if (/\b(i have|i've|i (recently |also )?(managed|designed|built|wrote|edited|ran|created|made|grew|launched|cleaned|translated)|worked (with|on)|for a client|in my project|last year)\b/i.test(cover)) exp += 15;
  else expNotes.push(f("Mention one similar thing you've done, even a class or practice project, and what came of it.", "Koi milta julta kaam batayein jo aap ne kiya, chahe class ya practice project ho, aur us ka nateeja."));
  if (/\d/.test(cover)) exp += 10;
  crit.push({ id: "experience", label: { en: "Relevant experience and portfolio", ur: "Mutaliqa tajurba aur portfolio" }, weight: 15, score: Math.min(100, exp), notes: expNotes });

  // 7. Pricing and timeline
  let price = 0;
  const priceNotes = [];
  if (p.bid > 0) {
    if (job.type === "fixed") {
      const r = p.bid / job.budget[0];
      if (r >= 0.8 && r <= 1.1) {
        price = 100;
        priceNotes.push(g(`$${p.bid} is in line with the client's $${job.budget[0]} budget.`, `$${p.bid} client ke $${job.budget[0]} budget ke mutabiq hai.`));
      } else if (r >= 0.6 && r < 0.8) {
        price = 70;
        priceNotes.push(f(`$${p.bid} is below the $${job.budget[0]} budget. A small discount is fine for a new freelancer, but don't undersell.`, `$${p.bid} $${job.budget[0]} budget se kam hai. Naye freelancer ke liye thori riayat theek hai, lekin bohat kam na karein.`));
      } else if (r < 0.6) {
        price = 30;
        priceNotes.push(f(`$${p.bid} is far below the $${job.budget[0]} budget. Very low bids make clients worry about quality.`, `$${p.bid} $${job.budget[0]} budget se bohat kam hai. Bohat kam bid se clients ko quality ki fikr hoti hai.`));
      } else if (r <= 1.3) {
        price = 60;
        priceNotes.push(f(`$${p.bid} is above the budget. If you bid higher, explain what extra value the client gets.`, `$${p.bid} budget se zyada hai. Zyada bid ki to batayein client ko kya izafi faida milega.`));
      } else {
        price = 20;
        priceNotes.push(f(`$${p.bid} is well above the $${job.budget[0]} budget; most clients won't consider it.`, `$${p.bid} $${job.budget[0]} budget se kaafi zyada hai; aksar clients ghaur nahi karenge.`));
      }
      const tl = TIMELINES.find((t) => t.id === p.timeline);
      const maxDays = { lt1: 30, "1to3": 90, "3to6": 180, gt6: 365 }[job.duration];
      if (tl && tl.days > maxDays) {
        price -= 20;
        priceNotes.push(f(`"${tl.label.en}" is longer than the client's timeline. Plan to deliver faster.`, `"${tl.label.ur}" client ke waqt se lamba hai. Jaldi deliver karne ka plan banayein.`));
      }
    } else {
      const [lo, hi] = job.budget;
      if (p.bid >= lo && p.bid <= hi) {
        price = 100;
        priceNotes.push(g(`$${p.bid}/hr is within the client's $${lo} to $${hi} range.`, `$${p.bid}/hr client ki $${lo} se $${hi} range mein hai.`));
      } else if (p.bid < lo) {
        price = p.bid >= lo * 0.7 ? 65 : 30;
        priceNotes.push(f(`$${p.bid}/hr is below the client's range ($${lo} to $${hi}). You can ask for at least $${lo}.`, `$${p.bid}/hr client ki range ($${lo} se $${hi}) se kam hai. Aap kam az kam $${lo} maang sakte hain.`));
      } else {
        price = p.bid <= hi * 1.25 ? 55 : 15;
        priceNotes.push(f(`$${p.bid}/hr is above the client's range ($${lo} to $${hi}). Justify it or come closer to $${hi}.`, `$${p.bid}/hr client ki range ($${lo} se $${hi}) se zyada hai. Wajah batayein ya $${hi} ke qareeb aayein.`));
      }
      if (profile.hourlyRate && Math.abs(profile.hourlyRate - p.bid) / Math.max(1, profile.hourlyRate) > 0.6) {
        priceNotes.push(f(`Your bid is very different from your profile rate ($${profile.hourlyRate}/hr). Clients notice.`, `Aap ki bid aap ke profile rate ($${profile.hourlyRate}/hr) se bohat mukhtalif hai. Clients notice karte hain.`));
        price -= 10;
      }
    }
  }
  crit.push({ id: "pricing", label: { en: "Pricing and timeline", ur: "Price aur waqt" }, weight: 10, score: Math.max(0, Math.min(100, price)), notes: priceNotes });

  const total = Math.round(crit.reduce((a, c) => a + c.score * c.weight, 0) / crit.reduce((a, c) => a + c.weight, 0));
  return { total, criteria: crit, covered, missing: missing.map((m) => m.id), wordCount: wc, errors };
}

export function attachableArt(profile: FlProfile) {
  return profile.portfolio.map((x) => ({ item: x, art: ART.find((a) => a.id === x.artId) }));
}
