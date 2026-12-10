// Marketing Lab expansion, part 2: community management (inbox triage, replies, crisis).
import type { Activity, Rule } from "@/lib/activity/types";
import { B, has, not, rule } from "@/lib/activity/grade";
import { pickBiz, rand, type MBiz } from "./strategy";

const NAMES = ["Ayesha", "Bilal", "Hira", "Usman", "Zainab", "Fahad", "Mahnoor", "Saad"];

export function replyRules(name: string, issue: string[], needDm: boolean): Rule[] {
  return [
    rule("name", 1, B("Uses the customer's name", "Customer ka naam liya"), B(`Start with their name (${name}): it feels human.`, `Unke naam (${name}) se shuru karein: insani lagta hai.`), has(name.toLowerCase())),
    rule("sorry", 2, B("Apologises sincerely", "Dil se maafi"), B("Say sorry for their experience (without arguing).", "Unke tajurbe par maafi maangein (behas ke baghair)."), has("sorry", "apolog", "maafi", "maazrat", "regret")),
    rule("issue", 2, B("Mentions the actual problem", "Asal masla ka zikr"), B(`Show you read it: mention ${issue[0]}.`, `Dikhayein ke parha: ${issue[0]} ka zikr karein.`), has(...issue)),
    rule("next", 2, B("Gives a clear next step", "Wazeh agla qadam"), B("Say what happens next (refund, replacement, call back, by when).", "Batayein aage kya hoga (refund, badal, call back, kab tak)."), has("refund", "replace", "exchange", "call", "send", "fix", "today", "tomorrow", "within", "hours", "will", "arrange", "check")),
    ...(needDm ? [rule("dm", 2, B("Moves private details to DM", "Private tafseel DM mein"), B("Ask them to DM / WhatsApp their order number: never ask for phone numbers or addresses in public comments.", "Order number DM / WhatsApp karne ko kahein: public comments mein phone ya address kabhi na maangein."), has("dm", "inbox", "message us", "direct message", "whatsapp", "private"))] : []),
    rule("calm", 2, B("Calm, no blame", "Pursukoon, ilzam nahi"), B("Remove blaming words ('your fault', 'you should have', 'not our problem').", "Ilzam wale alfaz hatayein ('aap ki ghalti', 'aap ko chahiye tha', 'hamara masla nahi')."), not(has("your fault", "you should have", "not our problem", "read the description", "aap ki ghalti", "liar", "fake"))),
  ];
}

export const M5: Activity = {
  id: "mk-m5-inbox",
  lab: "marketing",
  code: "M5",
  level: "intermediate",
  kind: "lesson",
  title: B("Community management: the inbox", "Community management: inbox"),
  summary: B("Sort a busy morning of comments and DMs, then answer an angry customer properly.", "Comments aur DMs ki masroof subah sambhalein, phir naraz customer ko sahi jawab dein."),
  minutes: 18,
  objectives: [B("Decide how to handle each kind of message", "Har qism ke message ka tareeqa"), B("Reply to complaints professionally", "Shikayaton ka professional jawab")],
  skills: ["community management", "customer service", "tone"],
  prereq: ["mk-m4-captions"],
  xp: 45,
  passMark: 70,
  mentorStep: "community",
  make(seed) {
    const b = pickBiz(seed);
    const r = rand(seed, "m5");
    const n = [...NAMES].sort(() => r() - 0.5);
    const late = b.id === "tikka" || b.id === "khoya" ? "order arrived 2 hours late and cold" : "parcel arrived damaged and 5 days late";
    const msgs = [
      { id: "q", from: n[0], text: `What's the price and do you deliver to ${b.city === "Lahore" ? "Gujranwala" : "Rawalpindi"}?`, kind: "comment" as const },
      { id: "complaint", from: n[1], text: `Worst experience!! My ${late}. Nobody answered my calls. Never ordering again.`, kind: "comment" as const },
      { id: "spam", from: "crypto_king_99", text: "Earn $500 daily!!! Click my profile link 🔥🔥", kind: "comment" as const },
      { id: "praise", from: n[2], text: `Loved the ${b.product}! My sister wants one too 😍`, kind: "comment" as const },
      { id: "troll", from: n[3], text: "Overpriced rubbish, lol. Anyone who buys this is stupid.", kind: "comment" as const },
    ];
    const opts = [
      { id: "public", label: B("Reply publicly", "Public jawab") },
      { id: "dm", label: B("Reply publicly briefly, then move to DM", "Mukhtasar public jawab, phir DM") },
      { id: "hide", label: B("Hide or delete and report", "Chhupayein ya delete aur report") },
      { id: "calm", label: B("One calm, factual reply (or ignore); never argue", "Aik pursukoon, haqeeqi jawab (ya ignore); behas kabhi nahi") },
    ];
    const correct: Record<string, string> = { q: "public", complaint: "dm", spam: "hide", praise: "public", troll: "calm" };
    return {
      business: b.name,
      brief: { en: `It's 10 am and ${b.name}'s Instagram has new comments. Decide how to handle each, then write the reply to ${n[1]}'s complaint.`, ur: `Subah ke 10 baje hain aur ${b.name} ke Instagram par naye comments hain. Har ek ka tareeqa chunein, phir ${n[1]} ki shikayat ka jawab likhein.` },
      blocks: [{ k: "messages", title: B("New comments", "Naye comments"), items: msgs.map((m) => ({ from: m.from, text: m.text, kind: m.kind })) }],
      items: [
        ...msgs.map((m) => ({ k: "choice" as const, id: `act-${m.id}`, q: { en: `${m.from}: "${m.text.slice(0, 60)}${m.text.length > 60 ? "…" : ""}"`, ur: `${m.from}: "${m.text.slice(0, 60)}${m.text.length > 60 ? "…" : ""}"` }, options: opts, correct: [correct[m.id]], explain: m.id === "q" ? B("Questions are sales opportunities: answer publicly so others see it too.", "Sawal bechne ka mauqa hain: public jawab dein taake doosre bhi dekhein.") : m.id === "complaint" ? B("Acknowledge publicly (others are watching), then take order details to DM.", "Public tor par tasleem karein (doosre dekh rahe hain), phir order ki tafseel DM mein.") : m.id === "spam" ? B("Scam and spam comments harm your followers: hide or delete and report.", "Scam aur spam comments followers ko nuqsan dete hain: chhupayein ya delete karke report.") : m.id === "praise" ? B("Thank happy customers publicly and invite the sister to order.", "Khush customers ka public shukriya aur behen ko order ki dawat.") : B("Don't feed trolls: one calm fact (or nothing). Deleting honest criticism looks bad; insults to others can be hidden.", "Trolls ko khuraak na dein: aik pursukoon baat (ya kuch nahi). Imandar tanqeed delete karna bura lagta hai; doosron ki tauheen chhupa sakte hain."), points: 1, tag: "community" })),
        { k: "text", id: "reply", q: { en: `Write your public reply to ${n[1]}.`, ur: `${n[1]} ko apna public jawab likhein.` }, minWords: 20, maxWords: 80, rows: 5, points: 6, rules: replyRules(n[1], b.id === "tikka" || b.id === "khoya" ? ["late", "cold", "delay"] : ["damage", "late", "broken", "delay"], true), tag: "community" },
      ],
    };
  },
};

function crisisRules(b: MBiz): Rule[] {
  return [
    rule("ack", 2, B("Acknowledges the situation", "Surat-e-haal tasleem"), B("Say clearly that you've seen the reports.", "Saaf kahein ke reports dekhi hain."), has("aware", "seen", "know", "reports", "concern", "received")),
    rule("serious", 2, B("Takes it seriously", "Sanjeedgi se"), B("Show you take customers' health and safety seriously.", "Dikhayein ke customers ki sehat aur hifazat sanjeedgi se lete hain."), has("serious", "health", "safety", "priority", "care", "sorry", "apolog")),
    rule("act", 2, B("Says what you're doing now", "Abhi kya kar rahe hain"), B("Say what action is happening (investigating, pausing a batch, checking suppliers).", "Batayein kya ho raha hai (tehqeeq, batch rokna, suppliers check)."), has("investigat", "checking", "paused", "stopped", "review", "inspect", "testing")),
    rule("contact", 2, B("Gives a way to reach you", "Rabte ka tareeqa"), B("Tell affected people how to contact you directly.", "Mutasir logon ko batayein seedha rabta kaise karein."), has("dm", "whatsapp", "call", "email", "contact", "message", b.handle.toLowerCase())),
    rule("update", 1, B("Promises an update with a time", "Waqt ke saath update ka wada"), B("Say when you'll update (e.g. within 24 hours).", "Kab update denge (jaise 24 ghante mein)."), has("update", "within", "hours", "tomorrow", "today")),
    rule("noblame", 2, B("No blame or speculation", "Ilzam ya andaze nahi"), B("Don't blame customers, delivery riders or competitors, and don't guess causes.", "Customers, riders ya competitors par ilzam ya andaza na lagayein."), not(has("fake", "competitor", "lie", "rider's fault", "not our fault", "jhoot", "conspiracy", "exaggerat"))),
  ];
}

export const M6: Activity = {
  id: "mk-m6-crisis",
  lab: "marketing",
  code: "M6",
  level: "advanced",
  kind: "lesson",
  title: B("Crisis night", "Crisis ki raat"),
  summary: B("A complaint goes viral at night. Make the right calls, in order, and write the holding statement.", "Raat ko shikayat viral ho jati hai. Sahi tarteeb se faislay karein aur holding statement likhein."),
  minutes: 20,
  objectives: [B("Respond to a social media crisis step by step", "Social media crisis ka qadam ba qadam jawab"), B("Write a holding statement", "Holding statement likhein")],
  skills: ["crisis communication", "reputation"],
  prereq: ["mk-m5-inbox"],
  xp: 60,
  passMark: 70,
  mentorStep: "crisis",
  make(seed) {
    const b = pickBiz(seed, ["tikka", "khoya", "noor"]);
    const issue = b.id === "noor" ? "a rash after using the serum" : "food poisoning after a weekend order";
    return {
      business: b.name,
      brief: { en: `11 pm: a customer's post about ${issue} from ${b.name} has 4,000 shares. Comments are angry and a local news page has tagged you. A promotional post is scheduled for 9 am.`, ur: `Raat 11 baje: ${b.name} se ${issue} ke baare mein customer ki post 4,000 baar share ho chuki. Comments naraz hain aur aik local news page ne tag kiya. Subah 9 baje promotional post scheduled hai.` },
      blocks: [{ k: "metrics", items: [{ label: B("Shares", "Shares"), value: "4,000" }, { label: B("Angry comments (last hour)", "Naraz comments (pichhla ghanta)"), value: "620" }, { label: B("Scheduled post", "Scheduled post"), value: "9:00 am (sale)" }] }],
      items: [
        { k: "choice", id: "first", q: B("What do you do in the first hour?", "Pehle ghante mein kya karein?"), options: [{ id: "a", label: B("Delete the post's comments on your page and say nothing", "Apne page ke comments delete karein aur khamosh rahein") }, { id: "b", label: B("Pause the scheduled sale post and publish a short holding statement", "Scheduled sale post rokein aur mukhtasar holding statement dein") }, { id: "c", label: B("Reply to every angry comment arguing your side", "Har naraz comment par apni taraf ki behas") }, { id: "d", label: B("Wait until Monday when the owner is back", "Peer tak intezar jab owner wapas aaye") }], correct: ["b"], explain: B("Silence and deleting make it worse; a cheerful sale post during a crisis looks careless. Pause promotions and acknowledge quickly.", "Khamoshi aur delete se halaat bigarte hain; crisis mein khushi wali sale post be-parwahi lagti hai. Promotions rokein aur jaldi tasleem karein."), points: 2, tag: "community" },
        { k: "choice", id: "steps", multi: true, q: B("Which next steps are right? Tick all that apply.", "Kaun se agle qadam sahi hain? Sab tick karein."), options: [{ id: "contact", label: B("Contact the customer privately to understand and help", "Customer se private rabta karke samjhein aur madad karein") }, { id: "check", label: B("Check the batch, suppliers or kitchen records", "Batch, suppliers ya kitchen records check karein") }, { id: "blame", label: B("Post that competitors are spreading lies", "Post karein ke competitors jhoot phaila rahe hain") }, { id: "update", label: B("Post an update when you know more, as promised", "Wade ke mutabiq zyada maloom hone par update dein") }, { id: "buy", label: B("Buy fake positive reviews", "Jaali achi reviews khareedein") }], correct: ["contact", "check", "update"], explain: B("Help the person, find the facts, and keep your promise to update. Blaming and fake reviews destroy trust (and fake reviews break platform rules).", "Insaan ki madad, haqaiq dhoondein, aur update ka wada nibhayein. Ilzam aur jaali reviews bharosa khatam karte hain (aur jaali reviews platform rules todti hain)."), points: 3, tag: "community" },
        { k: "text", id: "statement", q: B("Write the holding statement (posted on your page tonight).", "Holding statement likhein (aaj raat page par)."), minWords: 35, maxWords: 110, rows: 6, points: 7, rules: crisisRules(b), tag: "community" },
      ],
    };
  },
};

export const COMMUNITY = [M5, M6];
