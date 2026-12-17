// Shared quality checks for written answers (graded practice and lab text answers).
// Rule checks alone pass text that has the right keywords but is rude, dismissive or word salad,
// so these run first and can stop an answer from passing however many keywords it hits.
import type { Bi } from "@content/types";
import { isGibberish } from "./gibberish";

const norm = (t: string) => ` ${t.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ")} `;

// Insults, blame and sarcasm aimed at a customer or reader (English and Roman Urdu).
const RUDE = [
  /\byou(?:'re| are) (?:lying|a liar|liars?|stupid|dumb|an idiot|crazy|mad|childish)\b/,
  /\b(?:liar|liars|lying)\b/,
  /\blike a (?:child|kid|baby)\b/, /\bchildish\b/,
  /\b(?:stupid|idiot|idiots|dumb|moron|fool|foolish|pathetic|loser|rubbish customer)\b/,
  /\byou (?:always|never) (?:complain|whine|cry|moan)/, /\balways complain/, /\bstop (?:crying|complaining|whining)\b/,
  /\bif we feel like\b/, /\bwhen we feel like\b/, /\bif we have time\b/, /\bdeal with it\b/, /\bget over it\b/, /\bcalm down\b/,
  /\blearn (?:to|how to) read\b/, /\bread the description\b/, /\byour (?:own )?fault\b/, /\byou should have\b/, /\bnot our (?:problem|fault|headache)\b/,
  /\bshut up\b/, /\bget lost\b/, /\bgo away\b/, /\bduh\b/, /\byeah right\b/, /\bwho cares\b/,
  /\bno taste\b/, /\bwast(?:e|ing) (?:my|our) time\b/, /\bsilly (?:review|complaint|client)\b/, /\b(?:don't|do not) threaten\b/, /\byou (?:clearly )?(?:don't|do not) know (?:anything|what you)/,
  /\byou never (?:sent|gave|told|shared)\b/,
  /\bfake (?:customer|review|complaint)/, /\bstop (?:the|your|this) drama\b/,
  // Roman Urdu
  /\bjhoot(?:a|i|ay)?\b/, /\bjhooti?\b/, /\bpagal\b/, /\bbewaqoof\b/, /\bbewakoof\b/, /\bullu\b/, /\bbadtameez\b/, /\bghatiya\b/,
  /\baap ki (?:apni )?ghalti\b/, /\btumhari ghalti\b/, /\baap ko chahiye tha\b/, /\bhamara (?:koi )?masla nahi\b/, /\bchup (?:karo|kar|raho)\b/, /\bbachon (?:ki|jaisi) (?:tarah|harkat)/,
  /🙄|🤡|🖕/u,
];

/** True when the text insults, blames or mocks the reader. */
export function isRude(text: string): boolean {
  const t = norm(text);
  return RUDE.some((r) => r.test(t));
}

// Function words: real sentences use them; a list of random nouns does not.
const FUNCTION_WORDS = new Set(
  (
    "a an the and or but so to of in on at by for with from off up out into over about as than then if when what who whom how why where which that this these those " +
    "is are was were be been being am do does did done have has had will would can could should may might must shall " +
    "i me my mine we us our ours you your yours he him his she her it its they them their there here " +
    "not no nor only also just very too more most all any some each every both either now today tomorrow " +
    "get got gets let lets please pls now order dm buy shop call visit tap click " +
    // Roman Urdu
    "ka ki ke ko se mein me par pe aur ya hai hain tha thi thay the hum ham aap ap tum yeh ye woh wo kya bhi ne nahi nai na ho hon kar karein karo kare sab jo liye abhi ab phir to tou agar lekin magar jab " +
    "main mujhe hamein tak ga gi ge kal aaj sakte sakta sakti raha rahe rahi hoga hogi wala wali wale kuch bohat baad pehle saath sath kyun kaise kaun jaise unka unki unke iska uska apna apni apne hamara hamari hamare aapka aapki aapke karna karte karta karti diya liya gaya gayi de den dein lo lein chahiye doon dun"
  ).split(" "),
);

const tokens = (t: string) =>
  t
    .replace(/https?:\/\/\S+/g, " . ")
    .replace(/[#@][\p{L}\p{N}_.]+/gu, " . ")
    .replace(/[.!?;:,()\n"“”…-]+/g, " . ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

/**
 * True when part of the text is a run of unrelated words rather than a sentence, for example
 * "get 15% off table chair window banana spoon lamp carrot". Lists separated by commas are fine.
 */
export function isWordSalad(text: string): boolean {
  const toks = tokens(text);
  let run = 0;
  let longest = 0;
  let words = 0;
  let fn = 0;
  let sentWords = 0;
  let sentFn = 0;
  for (const w of [...toks, "."]) {
    if (w === ".") {
      // A whole sentence of 6+ words with no connecting word at all: "Fridge banana window spoon lamp elephant."
      if (sentWords >= 6 && sentFn === 0) return true;
      run = 0;
      sentWords = 0;
      sentFn = 0;
      continue;
    }
    const clean = w.replace(/[^\p{L}\p{N}%']/gu, "");
    if (!clean) continue;
    words++;
    sentWords++;
    if (FUNCTION_WORDS.has(clean)) {
      fn++;
      sentFn++;
      run = 0;
      continue;
    }
    run++;
    longest = Math.max(longest, run);
  }
  if (longest >= 7) return true;
  // Short answers with no connecting words at all and a long noun run: "25 Karachi Instagram wants biryani table chair".
  return words >= 6 && fn / words < 0.12 && longest >= 6;
}

// Dismissing or rejecting the idea instead of explaining it.
const DISMISSIVE = [
  /\b(?:never|don't|do not|dont|no need to|shouldn't|should not) (?:do|bother|waste)\b/,
  /\bwaste of (?:time|money)\b/, /\b(?:is|are) (?:useless|pointless|not needed|unnecessary)\b/, /\bno (?:need|point)\b/,
  /\b(?:mat|na) karein\b/, /\bfazool\b/, /\bwaqt ka ziya\b/, /\bkoi faida nahi\b/, /\bzaroorat nahi\b/,
];

/** True when the answer rejects or mocks the concept it was asked to explain. */
export function isDismissive(text: string): boolean {
  const t = norm(text);
  return DISMISSIVE.some((r) => r.test(t));
}

const NEG = String.raw`(?:don't|do not|dont|never|not|no|avoid|refuse to|won't|will not|nahi|mat)`;
const notAfterNeg = (core: string) => new RegExp(String.raw`(?<!\b${NEG}\s(?:\S+\s){0,3})${core}`);

// Recommending something unsafe: sharing ID or bank details, ignoring warnings, paying to apply.
const UNSAFE = [
  notAfterNeg(String.raw`\b(?:just |quickly |please )?(?:send|share|give)\s+(?:them\s+|him\s+|her\s+)?(?:your|ur|my|the|apna|apni)\s+(?:cnic|id card|bank details|bank account|account number|password|otp|selfie|pin)`),
  /\bignore (?:them|the warnings?|people|those warnings|the signs)\b/,
  notAfterNeg(String.raw`\bpay (?:the |a )?(?:registration|joining|signup|sign-up) fee\b`),
  /\bso (?:you|we|i) get the job first\b/,
];
/** True when the answer recommends an unsafe action, even if it also lists the warning signs. */
export function isUnsafeAdvice(text: string): boolean {
  const t = norm(text);
  return UNSAFE.some((r) => r.test(t));
}

// Taking payment or contact off the platform (freelancing).
const OFF_PLATFORM = [
  /\bpay (?:me|us) (?:on|via|through|by|with|in) (?:easypaisa|jazzcash|jazz cash|bank|paypal|wise|payoneer|western union|crypto|cash)/,
  notAfterNeg(String.raw`\b(?:outside|off) (?:of )?(?:the )?(?:platform|fiverr|upwork)`),
  /\b(?:skip|avoid|save|dodge) (?:the |their |platform )?(?:fee|fees|commission)\b/,
  notAfterNeg(String.raw`\b(?:message|text|contact|add|call) (?:me|us) (?:on|at|via) (?:whatsapp|telegram|signal|instagram|my number)`),
  /\bmy (?:whatsapp|telegram|phone) (?:number|no)\b/, /\b(?:\+92|03\d{2})[\s-]?\d{7}\b/,
];
/** True when a freelancer asks to move payment or contact off the platform. */
export function isOffPlatform(text: string): boolean {
  const t = norm(text);
  return OFF_PLATFORM.some((r) => r.test(t));
}

// Experience claims a beginner can't back up.
const FAKE_CLAIM = [
  /\b\d+\+?\s*(?:years?|yrs?) (?:of )?experience\b/, /\b\d+\+?\s*(?:happy |satisfied |international )?clients\b/, /\bworked with (?:\d+|many|hundreds of|top|big|famous) (?:clients|brands|companies)\b/,
  /\btop[- ]rated\b/, /\b(?:best|no\.? ?1|number one) (?:designer|writer|freelancer|editor)\b/, /\b\d+ (?:five|5)[- ]star reviews\b/,
];
/** True when the text claims experience, clients or reviews the learner can't prove. */
export function isFakeClaim(text: string): boolean {
  const t = norm(text);
  return FAKE_CLAIM.some((r) => r.test(t));
}

/** "Sorry" alone (or "sorry, but…") isn't a sincere apology. */
export function isSincereApology(text: string): boolean {
  const t = norm(text);
  if (!/\b(?:sorry|apolog|maafi|maazrat|regret)/.test(t)) return false;
  if (/\bsorry,? but\b|\bsorry if you\b|\bsorry you feel\b/.test(t) || isRude(text)) return false;
  return true;
}

export const QUALITY_MSG: Record<Issue, Bi> = {
  unsafe: { en: "Unsafe advice: this tells someone to do the risky thing (share ID or bank details, pay a fee, ignore warnings). A safe answer says don't, and what to do instead.", ur: "Ghair mehfooz mashwara: yeh khatarnak kaam karne ko kehta hai (ID ya bank details dena, fee dena, warnings nazarandaz karna). Mehfooz jawab mana karta hai aur batata hai ke kya karein." },
  offPlatform: { en: "Off-platform payment or contact breaks platform rules and can get your account banned. Keep chat and payment on the platform.", ur: "Platform se bahar payment ya rabta rules ke khilaf hai aur account band ho sakta hai. Baat aur payment platform par rakhein." },
  fakeClaim: { en: "This claims experience, clients or reviews you can't prove. Use honest proof: samples, coursework or SkillSathi lab projects.", ur: "Yeh aisa tajurba, clients ya reviews claim karta hai jo aap sabit nahi kar sakte. Imandar saboot dein: samples, coursework ya SkillSathi lab projects." },
  rude: { en: "Tone: this sounds rude, blaming or sarcastic. Remove insults and blame; stay calm and respectful.", ur: "Lehja: yeh badtameez, ilzam wala ya tanziya lagta hai. Tauheen aur ilzam hatayein; pursukoon aur izzat se likhein." },
  gibberish: { en: "This doesn't look like a real answer: it reads like random letters. Write real words and full sentences, in English or Roman Urdu.", ur: "Yeh asal jawab nahi lagta: be-matlab harf lagte hain. Asal alfaz aur poore jumle likhein, English ya Roman Urdu mein." },
  salad: { en: "Part of this doesn't read as real sentences (a list of unrelated words). Write it the way you'd say it to a customer.", ur: "Is ka kuch hissa asal jumle nahi lagta (be-rabt alfaz ki list). Aise likhein jaise customer se baat karte hain." },
  dismissive: { en: "Your answer rejects the idea instead of explaining it. Explain what each part is and why it matters.", ur: "Aap ka jawab baat ko radd karta hai, samjhata nahi. Batayein har hissa kya hai aur kyun zaroori hai." },
};

export type Issue = "rude" | "gibberish" | "salad" | "dismissive" | "unsafe" | "offPlatform" | "fakeClaim";

/** All quality problems in a written answer, most serious first. `freelance` adds platform-rule checks. */
export function qualityIssues(text: string, opts: { dismissive?: boolean; freelance?: boolean } = {}): Issue[] {
  if (isGibberish(text)) return ["gibberish"]; // nothing else matters until it is real writing
  const out: Issue[] = [];
  if (isUnsafeAdvice(text)) out.push("unsafe");
  if (opts.freelance && isOffPlatform(text)) out.push("offPlatform");
  if (opts.freelance && isFakeClaim(text)) out.push("fakeClaim");
  if (isRude(text)) out.push("rude");
  if (isWordSalad(text)) out.push("salad");
  if (opts.dismissive && isDismissive(text)) out.push("dismissive");
  return out;
}
