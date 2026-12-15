// Simulated evaluator. Rule-based, no AI. Results are always saved and shown as
// "demo" / "Simulated marking". It handles multiple choice, true/false, numbers,
// Excel formulas and keyword rubrics, and names the exact mistake it found.
import type { Bi, FormulaCriteria, Rubric } from "@content/types";
import type { Verdict } from "@/config/scoring";
import { QUALITY_MSG, qualityIssues } from "@/lib/quality/text";

export type EvaluableExercise = {
  type: string;
  checkType: string;
  options?: { id: string; text: Bi }[] | null;
  correctAnswer: unknown;
  criteria?: unknown;
};

export type EvalResult = {
  verdict: Verdict;
  confidence: number;
  shown: Bi[];
  fix: Bi[];
  follow: Bi | null;
};

const bi = (en: string, ur: string): Bi => ({ en, ur });

export function evaluateDemo(ex: EvaluableExercise, rawAnswer: string): EvalResult {
  const answer = (rawAnswer ?? "").trim();
  switch (ex.checkType) {
    case "choice":
      return evalChoice(ex, answer);
    case "number":
      return evalNumber(Number(ex.correctAnswer), answer);
    case "formula":
      return evalFormula(ex.criteria as FormulaCriteria, answer);
    default:
      return evalRubric(ex.criteria as Rubric | undefined, answer);
  }
}

function evalChoice(ex: EvaluableExercise, answer: string): EvalResult {
  const correctId = String(ex.correctAnswer);
  const picked = ex.options?.find((o) => o.id === answer);
  const right = ex.options?.find((o) => o.id === correctId);
  if (answer === correctId) {
    return { verdict: "correct", confidence: 1, shown: [], fix: [], follow: null };
  }
  return {
    verdict: "incorrect",
    confidence: 1,
    shown: picked ? [bi(`You chose "${picked.text.en}".`, `Aap ne "${picked.text.ur}" chuna.`)] : [bi("No option was chosen.", "Koi option nahi chuna gaya.")],
    fix: right ? [bi(`The right answer is "${right.text.en}".`, `Sahi jawab "${right.text.ur}" hai.`)] : [],
    follow: null,
  };
}

export function parseNumber(s: string): number | null {
  const cleaned = s.toLowerCase().replace(/pkr|rs\.?|rupees?|%|,|\s/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  return Number(cleaned);
}

function evalNumber(correct: number, answer: string): EvalResult {
  const n = parseNumber(answer);
  if (n === null) {
    return {
      verdict: "unsure",
      confidence: 0.3,
      shown: [bi("We could not read a number in your answer.", "Aap ke jawab mein number samajh nahi aaya.")],
      fix: [],
      follow: bi("Please type only the number, for example 250000.", "Sirf number likhein, jaise 250000."),
    };
  }
  if (Math.abs(n - correct) < 0.001) return { verdict: "correct", confidence: 1, shown: [], fix: [], follow: null };
  if (Math.abs(n * 100 - correct) < 0.001) {
    return {
      verdict: "partly",
      confidence: 0.9,
      shown: [bi(`You wrote ${n}, which is a fraction, not a percent.`, `Aap ne ${n} likha, jo fraction hai, percent nahi.`)],
      fix: [bi("Multiply by 100 to get the percent.", "Percent ke liye 100 se zarb dein.")],
      follow: null,
    };
  }
  const dir = n < correct ? bi("lower", "kam") : bi("higher", "zyada");
  return {
    verdict: "incorrect",
    confidence: 0.95,
    shown: [bi(`You wrote ${n.toLocaleString("en-US")}. That is ${dir.en} than the right answer.`, `Aap ne ${n.toLocaleString("en-US")} likha. Yeh sahi jawab se ${dir.ur} hai.`)],
    fix: [bi("Recheck which rows you included, then add them again.", "Dobara check karein ke kaun si rows shamil kin, phir dobara jama karein.")],
    follow: null,
  };
}

export function normaliseFormula(s: string): string {
  return s
    .trim()
    .replace(/[“”„″]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/;/g, ",")
    .replace(/\s+/g, "")
    .toUpperCase();
}

function evalFormula(c: FormulaCriteria, answer: string): EvalResult {
  if (!answer) return { verdict: "incorrect", confidence: 1, shown: [bi("The answer is empty.", "Jawab khaali hai.")], fix: [bi("Type a formula that starts with =.", "= se shuru hone wala formula likhein.")], follow: null };
  const f = normaliseFormula(answer);
  const accepted = c.accepted.map(normaliseFormula);
  if (accepted.includes(f)) return { verdict: "correct", confidence: 0.95, shown: [], fix: [], follow: null };

  // Correct apart from the leading "=".
  if (!f.startsWith("=") && accepted.includes("=" + f)) {
    return {
      verdict: "partly",
      confidence: 0.9,
      shown: [bi("Your formula is missing the = sign at the start.", "Aap ke formula ke shuru mein = ka nishan nahi hai.")],
      fix: [bi("Every formula must start with =.", "Har formula = se shuru hota hai.")],
      follow: null,
    };
  }
  if (parseNumber(answer) !== null) {
    return {
      verdict: "incorrect",
      confidence: 0.9,
      shown: [bi("You typed a number, not a formula.", "Aap ne number likha, formula nahi.")],
      fix: [bi(`Write a formula with ${c.fn}, starting with =.`, `${c.fn} ke saath formula likhein, = se shuru karein.`)],
      follow: null,
    };
  }
  const shown: Bi[] = [];
  const fix: Bi[] = [];
  if (!f.startsWith("=")) {
    shown.push(bi("The formula does not start with =.", "Formula = se shuru nahi hota."));
    fix.push(bi("Start the formula with =.", "Formula = se shuru karein."));
  }
  const fnRe = new RegExp(`(^|[^A-Z])${c.fn}\\(`);
  const usesFn = fnRe.test(f) || (c.fn === "SUMIF" && f.includes("SUMIFS("));
  if (!usesFn) {
    shown.push(bi(`The formula does not use ${c.fn}.`, `Formula mein ${c.fn} use nahi hua.`));
    fix.push(bi(`Use the ${c.fn} function.`, `${c.fn} function use karein.`));
  }
  const missing = c.mustContain.filter((m) => !f.includes(normaliseFormula(m.text)));
  for (const m of missing) {
    shown.push(bi(`Missing or wrong: ${m.label.en}.`, `Ghayab ya ghalat: ${m.label.ur}.`));
    fix.push(m.fix);
  }
  if (shown.length === 0) {
    // All the parts are present but the formula is in an unusual form.
    return {
      verdict: "unsure",
      confidence: 0.4,
      shown: [bi("Your formula has the right parts but is written in a way we could not check for sure.", "Aap ke formula mein sahi hissay hain lekin is tarah likha hai ke hum pakka check nahi kar sake.")],
      fix: [],
      follow: bi("What result do you expect this formula to give, and why?", "Aap ke khayal mein yeh formula kya result dega, aur kyun?"),
    };
  }
  // Names like "Sales" instead of cell ranges may be named ranges we cannot see: ask.
  const names = bareNames(f);
  const missingRefs = missing.filter((m) => /[A-Z]+\d+/.test(m.text) && !m.text.includes('"'));
  if (usesFn && names.length > 0 && missingRefs.length > 0) {
    return {
      verdict: "unsure",
      confidence: 0.35,
      shown: [bi(`Your formula uses ${names.join(", ")} instead of cell ranges.`, `Aap ke formula mein cell ranges ki jagah ${names.join(", ")} hai.`)],
      fix: [],
      follow: bi(`Is ${names[0]} a named range in your sheet? If yes, which cells does it cover? If not, rewrite it with cell ranges like C2:C9.`, `Kya ${names[0]} aap ki sheet mein named range hai? Agar haan, to kaun se cells? Agar nahi, to C2:C9 jaisi ranges ke saath dobara likhein.`),
    };
  }
  const partsOk = c.mustContain.length - missing.length;
  const verdict: Verdict = usesFn && partsOk >= Math.ceil(c.mustContain.length / 2) ? "partly" : "incorrect";
  return { verdict, confidence: 0.85, shown, fix, follow: null };
}

function evalRubric(r: Rubric | undefined, answer: string): EvalResult {
  if (!r) return { verdict: "unsure", confidence: 0.2, shown: [], fix: [], follow: bi("Can you explain your answer in a bit more detail?", "Kya aap apna jawab thora tafseel se likh sakte hain?") };
  const text = answer.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words === 0) {
    return { verdict: "incorrect", confidence: 1, shown: [bi("The answer is empty.", "Jawab khaali hai.")], fix: [bi("Write a few sentences.", "Kuch jumle likhein.")], follow: null };
  }
  // Keywords alone can't make an answer right: rude, dismissive or word-salad answers fail first.
  const issues = qualityIssues(answer, { dismissive: true });
  if (issues.length) {
    return { verdict: "incorrect", confidence: 0.9, shown: issues.map((i) => QUALITY_MSG[i]), fix: [bi("Answer the question in your own words, in full sentences.", "Sawal ka jawab apne alfaz mein, poore jumlon mein likhein.")], follow: null };
  }
  const hit = r.points.filter((p) => p.any.some((k) => text.includes(k)));
  const miss = r.points.filter((p) => !hit.includes(p));
  // Three words or fewer: too little to judge, so ask instead of guessing.
  if (words <= 3) {
    return {
      verdict: "unsure",
      confidence: 0.3,
      shown: [bi("Your answer is very short, so we cannot tell if you fully understand.", "Aap ka jawab bohat chhota hai, is liye pata nahi chal raha ke aap poori tarah samjhe ya nahi.")],
      fix: [],
      follow: r.followUp ?? bi("Can you add a little more detail?", "Kya aap thori aur detail likh sakte hain?"),
    };
  }
  const shown = miss.map((p) => bi(`Your answer does not mention ${p.label.en}.`, `Aap ke jawab mein ${p.label.ur} nahi hai.`));
  const fix = miss.map((p) => p.fix);
  const ratio = hit.length / r.points.length;
  let verdict: Verdict = ratio === 1 ? "correct" : ratio >= 0.5 ? "partly" : "incorrect";
  if (verdict === "correct" && r.minWords && words < r.minWords) {
    verdict = "partly";
    shown.push(bi("Your answer covers the points but is very brief.", "Aap ka jawab points cover karta hai lekin bohat mukhtasar hai."));
    fix.push(bi("Add a little detail or an example for each point.", "Har point ke saath thori detail ya misal likhein."));
  }
  return { verdict, confidence: 0.6, shown, fix, follow: null };
}

/** Unquoted names in a formula that are not functions, cell references or TRUE/FALSE. */
function bareNames(f: string): string[] {
  const noStrings = f.replace(/"[^"]*"/g, "");
  const out = new Set<string>();
  for (const m of noStrings.matchAll(/[A-Z_][A-Z0-9_.]*/g)) {
    const tok = m[0];
    const after = noStrings[m.index! + tok.length];
    if (after === "(") continue; // function
    if (/^[A-Z]{1,3}\d+$/.test(tok) || /^[A-Z]{1,3}$/.test(tok) && (after === ":" || noStrings[m.index! - 1] === ":")) continue; // cell or column ref
    if (tok === "TRUE" || tok === "FALSE") continue;
    out.add(tok.charAt(0) + tok.slice(1).toLowerCase());
  }
  return [...out];
}
