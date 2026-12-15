// Shared quality checks for written answers (graded practice and lab text answers).
// Rule checks alone pass text that has the right keywords but is rude, dismissive or word salad,
// so these run first and can stop an answer from passing however many keywords it hits.
import type { Bi } from "@content/types";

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
    "ka ki ke ko se mein me par pe aur ya hai hain tha thi thay the hum ham aap ap tum yeh ye woh wo kya bhi ne nahi nai na ho hon kar karein karo kare sab jo liye abhi ab phir to tou agar lekin magar jab"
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
  for (const w of toks) {
    if (w === ".") {
      run = 0;
      continue;
    }
    const clean = w.replace(/[^\p{L}\p{N}%']/gu, "");
    if (!clean) continue;
    words++;
    if (FUNCTION_WORDS.has(clean)) {
      fn++;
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

export const QUALITY_MSG: Record<"rude" | "salad" | "dismissive", Bi> = {
  rude: { en: "Tone: this sounds rude, blaming or sarcastic. Remove insults and blame; stay calm and respectful.", ur: "Lehja: yeh badtameez, ilzam wala ya tanziya lagta hai. Tauheen aur ilzam hatayein; pursukoon aur izzat se likhein." },
  salad: { en: "Part of this doesn't read as real sentences (a list of unrelated words). Write it the way you'd say it to a customer.", ur: "Is ka kuch hissa asal jumle nahi lagta (be-rabt alfaz ki list). Aise likhein jaise customer se baat karte hain." },
  dismissive: { en: "Your answer rejects the idea instead of explaining it. Explain what each part is and why it matters.", ur: "Aap ka jawab baat ko radd karta hai, samjhata nahi. Batayein har hissa kya hai aur kyun zaroori hai." },
};

/** All quality problems in a written answer, most serious first. */
export function qualityIssues(text: string, opts: { dismissive?: boolean } = {}): ("rude" | "salad" | "dismissive")[] {
  const out: ("rude" | "salad" | "dismissive")[] = [];
  if (isRude(text)) out.push("rude");
  if (isWordSalad(text)) out.push("salad");
  if (opts.dismissive && isDismissive(text)) out.push("dismissive");
  return out;
}
