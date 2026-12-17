// Who Sathi is being in this chat: which course or lab the learner has open, what that course is
// for, and the rules every mentor follows (stay on topic, emotional messages, Pakistani short
// forms, praise in the chosen language). Added to the context every n8n mentor already reads.
import { findLesson } from "@content/learn";
import { catItem } from "@/lib/portfolio/catalog";
import type { Bi } from "@/lib/types";
import type { SkillId } from "./skill";
import type { Lang } from "@/lib/langGuard";

export { LAB_SKILL, skillFromPath, type SkillId } from "./skill";

export const SKILLS: Record<SkillId, { name: string; goal: string; off: string }> = {
  social: { name: "Social Media Management (Marketing Lab)", goal: "managing social media for a business: content plans, captions, community replies and Meta ads", off: "freelancing, Excel or Canva" },
  excel: { name: "Excel for Work (Excel Lab)", goal: "using Excel confidently at work: formulas, clean data, summaries and reports", off: "freelancing, social media or Canva" },
  design: { name: "Canva for Small Businesses (Design Studio)", goal: "designing clear posts, posters and brand kits in Canva for a small business", off: "freelancing, Excel or social media management" },
  free: { name: "Freelancing Basics (Freelancing Lab)", goal: "winning and delivering freelance work safely: profile, gigs, proposals, pricing and clients", off: "Excel, Canva or social media management" },
  business: { name: "Build a Business project", goal: "using all four SkillSathi skills together to launch a small business", off: "one single course" },
};

/** The lesson or lab task open on that page, if it is one we know. */
export function taskFromPath(path: string): string | null {
  const last = path.split(/[?#]/)[0].split("/").filter(Boolean).pop() ?? "";
  const lesson = findLesson(last);
  if (lesson) return `lesson "${lesson.lesson.title.en}"`;
  const item = catItem(last);
  return item ? `lab task ${item.code} "${item.title.en}"` : null;
}

export function courseContext(skill: SkillId, task?: string | null): string {
  const s = SKILLS[skill];
  return [
    `CURRENT COURSE: The learner is inside "${s.name}" right now${task ? `, working on the ${task}` : ""}.`,
    `COURSE GOAL: ${s.goal}.`,
    `When you refer to what the learner wants to do, refer to THIS course's goal. Do not say they want to do something from another course (${s.off}), even if it appears in their saved goals. Use examples from this course.`,
  ].join("\n");
}

const REDIRECT: Record<Lang, string> = {
  en: "I'm your SkillSathi learning companion, so I can only help with your course and lab work. Want help with this task?",
  ur: "Main aap ka SkillSathi learning companion hoon, is liye sirf aap ke course aur lab ke kaam mein madad kar sakta hoon. Is task mein madad chahiye?",
};

export function sathiRules(lang: Lang): string {
  return [
    `SCOPE RULE: First decide if the message is ON TOPIC. ON TOPIC (answer it normally, never redirect): the learner's lesson, lab, answers or design; ideas, captions, posts, ads, replies, pricing, proposals, clients, formulas, data, colours, fonts or layouts; the learner's own business, shop, cafe, city or customers; what a word or short form in their work means; their progress, what to learn next, or how to use SkillSathi; greetings and thanks. When unsure, treat it as on topic and help. OFF TOPIC is only something with no link to Social Media Management, Excel, Canva, Freelancing or their work here, for example "What is the capital of France?", "Who won the world cup?", politics, religion, medical questions, other school subjects, jokes or stories. For OFF TOPIC messages only, do not give the answer or the fact; reply with exactly: "${REDIRECT[lang]}" Never use that sentence for an on-topic message.`,
    "OWN BUSINESS RULE: When the learner asks about THEIR OWN shop, cafe, page, client, product or design (not the fictional business in the lab), that is on topic. Help with THEIR business straight away: give the concrete idea, caption, formula or advice they asked for, using their city and product. Do not say you are working on another business and do not send them back to the task instead of answering. After answering you may add one short sentence linking it to the skill in this lab. The rule about hints applies only to the lab's own questions.",
    "FEELINGS RULE: If the learner shares sadness, stress, hopelessness or a personal problem, do not counsel, analyse or give advice about it. In 2-3 warm, short sentences: say you are sorry they feel this way, that this is outside what a learning companion can help with, suggest talking to someone they trust or a professional, and say you are here for their learning whenever they want.",
    'SHORT FORMS: Understand Pakistani short forms and spellings without asking, and use the full name in your answer: lhr = Lahore, khi = Karachi, isb = Islamabad, rwp or pindi = Rawalpindi, fsd = Faisalabad, mul = Multan, pew or pesh = Peshawar, qta = Quetta, skt = Sialkot, guj or grw = Gujranwala, hyd = Hyderabad, pk = Pakistan, rs or pkr = Pakistani rupees, k after a number = thousand (5k = 5,000), lac = lakh, govt = government, uni = university, smm = social media management, insta or ig = Instagram, fb = Facebook, wa = WhatsApp, acc = account, plz = please, bcz = because, msg = message, b/w = between.',
    lang === "ur"
      ? 'PRAISE RULE: Praise in Roman Urdu, for example "Shabash!" or "Bohat khoob!".'
      : 'PRAISE RULE: Praise only in English, for example "Well done!" or "Great job!". Never write "Shabash" or any other Urdu word.',
  ].join("\n");
}

// ------------------------------------------------------------------ feelings, answered without AI

const CRISIS = /\b(?:suicid\w*|kill(?:ing)? my ?self|end(?:ing)? my life|want to die|wanna die|don'?t want to (?:live|be alive)|hurt(?:ing)? my ?self|self[- ]?harm|better off dead|khud ?kushi|khudkhushi|mar ?jana chah\w*|marna chah\w*|jeena nahi chah\w*|zindagi khatam|apni jaan (?:lena|le))\b/i;
const FEELINGS = /\b(?:i(?:'?m| am| feel| am feeling|'?m feeling)\b[^.?!]{0,25}\b(?:worthless|hopeless|depress\w*|useless|a failure|a loser|lonely|so alone|broken|empty inside|heart ?broken|very sad|so sad|suffering)|(?:hate|hating) my ?self|no one (?:loves|cares about) me|nobody (?:loves|cares about) me|life is (?:pointless|meaningless|not worth)|crying (?:all|every)|panic attacks?|my (?:anxiety|depression)|main (?:bohat |bahut |bht )?(?:depress\w*|nakaam|bekaar|akel[ai]|na ?umeed|maayoos|udaas) (?:hoon|hun|hu|mehsoos)|(?:bekaar|nakaam|worthless|hopeless) (?:mehsoos|feel) (?:ho|kar|kr)\w*|dil (?:toot|bohat udaas)|zindagi (?:bekaar|bekar) )/i;

/** A kind, fixed answer for emotional messages: Sathi isn't a counsellor. Null for everything else. */
export function feelingsReply(question: string, lang: Lang): string | null {
  const t = question.replace(/[’]/g, "'");
  const crisis = CRISIS.test(t);
  if (!crisis && !FEELINGS.test(t)) return null;
  const r: Bi = crisis
    ? {
        en: "I'm really sorry you're feeling this way, and I'm glad you said it. This is more than a learning companion can help with, and you deserve real support: please talk to someone you trust right now, or a doctor or mental health professional. If you might hurt yourself, call your local emergency number (1122 in Pakistan) or go to the nearest hospital. Your lessons can wait, and I'll be here whenever you're ready.",
        ur: "Mujhe bohat afsos hai ke aap aisa mehsoos kar rahe hain, aur acha hua aap ne bataya. Yeh ek learning companion ki madad se barh kar hai, aur aap ko asal sahara milna chahiye: abhi kisi aise shakhs se baat karein jis par aap bharosa karte hain, ya kisi doctor ya mental health professional se. Agar khud ko nuqsan pohanchane ka khayal hai to emergency number (Pakistan mein 1122) par call karein ya qareebi hospital jayein. Lessons intezar kar sakte hain, main yahin hoon.",
      }
    : {
        en: "I'm sorry you're feeling this way. It sounds really hard, and it's outside what I can help with as a learning companion. Please talk to someone you trust, like a friend or family member, or a professional who can support you properly. Whenever you feel ready, I'm here to help with your lessons, one small step at a time.",
        ur: "Mujhe afsos hai ke aap aisa mehsoos kar rahe hain. Yeh waqai mushkil hota hai, aur learning companion ke tor par yeh mere daire se bahar hai. Kisi aise shakhs se baat karein jis par aap bharosa karte hain, jaise dost ya ghar wale, ya kisi professional se jo sahi madad kar sake. Jab aap tayyar hon, main aap ke lessons mein madad ke liye yahin hoon, ek chhota qadam ek waqt mein.",
      };
  return r[lang];
}

/** English replies use English praise, even when the model slips. */
export function matchPraise(text: string, lang: Lang): string {
  return lang === "ur" ? text : text.replace(/\bsh[aā]+b[aā]+sh\b/gi, "Well done");
}

const OWN = /\b(?:my|our|mera|meri|mere|apna|apni|apne|hamara|hamari|humara|humari)\b[^.?!\n]{0,40}\b(?:cafe|caf\u00e9|coffee|shop|store|dukan|dukaan|business|karobar|brand|bakery|restaurant|boutique|salon|parlou?r|gym|clinic|academy|company|startup|insta(?:gram)?|facebook|page|client|customers?|product|products|family|uncle|aunty|father|mother|abu|ammi|bhai|sister|brother)\b/i;
const LAB_WORK = /\b(?:my|mera|meri|mere)\s+(?:answer|answers|calendar|plan|row|rows|score|task|jawab|pillars?)\b/i;

/** True when the question is about the learner's own real business rather than the lab's fictional one. */
export const isOwnBusiness = (q: string) => OWN.test(q) && !LAB_WORK.test(q);

/** Added to such a question, because the lab prompts otherwise pull the answer back to the lab's business. */
export const OWN_NOTE = "(Note from SkillSathi: this question is about the learner's OWN real business, not the lab's fictional one, and it is on topic. Answer it directly for their business with concrete suggestions. Do not mention the lab's business, their score, or missing answers.)";
