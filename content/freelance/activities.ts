// Freelancing Lab practice activities: pricing and fees, spotting unsafe listings, handling a
// vague brief, and saying no to out-of-scope work. Seeded so every attempt has new numbers.
import { shuffle } from "@/lib/lab/random";
import { isRude, isSincereApology } from "@/lib/quality/text";
import type { Activity, Check } from "@/lib/activity/types";
import type { Bi } from "@content/types";
import { B, has, hasNumber, not, rule } from "@/lib/activity/grade";
import { hash32, rng } from "@/lib/lab/random";

const rand = (seed: number, salt: string) => rng(hash32(`${seed}:${salt}`));
const NAMES = ["Ayesha", "Bilal", "Hira", "Usman", "Mahnoor", "Hamza", "Zainab", "Saad"];
// Each job type has its own "not what I wanted" complaint, the missing input behind it, and the words a reply should use.
type Mismatch = { complaint: string; missing: Bi; ask: Bi; words: string[] };
const NICHES: { skill: string; client: string; task: string; mismatch: Mismatch }[] = [
  { skill: "Canva social media posts", client: "a bakery in Toronto", task: "12 Instagram posts for a new menu", mismatch: { complaint: "These are not what I wanted at all. The colours are wrong and it looks cheap. I want a refund or I'll leave a 1-star review.", missing: B("the client's brand colours were never shared with you", "client ne brand colours kabhi nahi diye"), ask: B("ask for brand colours and examples", "brand colours aur examples maangein"), words: ["colour", "color", "brand", "look", "style", "design"] } },
  { skill: "Excel dashboards", client: "a logistics startup in Dubai", task: "a monthly sales dashboard from 3 CSV files", mismatch: { complaint: "This dashboard is useless to me. It shows the wrong totals and none of the charts I need. I want a refund or I'll leave a 1-star review.", missing: B("the client never said which totals and charts they needed", "client ne kabhi nahi bataya ke kaun se totals aur charts chahiye"), ask: B("ask which totals and charts they need", "poochein kaun se totals aur charts chahiye"), words: ["total", "chart", "number", "figure", "dashboard", "kpi", "data"] } },
  { skill: "Facebook and Instagram ads", client: "a skincare brand in the UK", task: "a 2-week ad campaign for a launch", mismatch: { complaint: "These ads are not what I wanted. The wording sounds nothing like our brand and the audience is wrong. I want a refund or I'll leave a 1-star review.", missing: B("the client's brand voice guide and target customer were never shared with you", "client ne brand voice guide aur target customer kabhi nahi diya"), ask: B("ask for their brand voice and ideal customer", "brand voice aur ideal customer poochein"), words: ["wording", "tone", "voice", "brand", "audience", "target", "copy"] } },
  { skill: "blog writing", client: "a travel agency in Malaysia", task: "4 blog posts about northern Pakistan tours", mismatch: { complaint: "These posts are not what I wanted at all. The tone is wrong and they don't mention our tour packages. I want a refund or I'll leave a 1-star review.", missing: B("the client never shared their tone of voice or which tour packages to feature", "client ne kabhi tone ya kaun se tour packages dikhane hain nahi bataya"), ask: B("ask for their tone and the packages to feature", "tone aur dikhane wale packages poochein"), words: ["tone", "package", "tour", "voice", "style", "post"] } },
];

export const F1: Activity = {
  id: "fl-f1-pricing",
  lab: "freelance",
  code: "F1",
  level: "beginner",
  kind: "lesson",
  title: B("Price your work (fees and PKR)", "Apne kaam ki qeemat (fees aur PKR)"),
  summary: B("Work out an hourly rate from a monthly goal, then what you actually receive after platform and withdrawal fees.", "Mahana target se ghante ka rate nikalein, phir platform aur withdrawal fees ke baad asal mein kitna milta hai."),
  minutes: 12,
  objectives: [B("Turn a PKR goal into a USD rate", "PKR target ko USD rate mein badlein"), B("Account for fees before quoting", "Quote se pehle fees ka hisaab")],
  skills: ["Pricing", "Fees", "Currency"],
  prereq: [],
  xp: 40,
  passMark: 70,
  make(seed) {
    const r = rand(seed, "f1");
    const name = NAMES[Math.floor(r() * NAMES.length)];
    const goal = [80000, 100000, 120000, 150000][Math.floor(r() * 4)];
    const hours = [60, 80, 100][Math.floor(r() * 3)];
    const rate = [275, 280, 285][Math.floor(r() * 3)];
    const fee = [10, 20][Math.floor(r() * 2)];
    const wfee = [2, 3][Math.floor(r() * 2)];
    const job = [150, 200, 250, 300][Math.floor(r() * 4)];
    const usdGoal = Math.round((goal / rate) * 100) / 100;
    const hourly = Math.round((usdGoal / hours) * 100) / 100;
    const grossNeeded = Math.round((usdGoal / (1 - fee / 100)) * 100) / 100;
    const net = Math.round((job * (1 - fee / 100) - wfee) * 100) / 100;
    const pkr = Math.round(net * rate);
    return {
      business: name,
      brief: { en: `${name} from Multan wants to earn Rs ${goal.toLocaleString("en-US")} a month freelancing, working about ${hours} billable hours. Use a practice rate of Rs ${rate} per USD.`, ur: `Multan ${name} freelancing se mahana Rs ${goal.toLocaleString("en-US")} kamana chahte hain, taqreeban ${hours} billable ghante. Practice rate Rs ${rate} fi USD.` },
      blocks: [{ k: "metrics", items: [{ label: B("Monthly goal", "Mahana target"), value: `Rs ${goal.toLocaleString("en-US")}` }, { label: B("Billable hours", "Billable ghante"), value: String(hours) }, { label: B("Platform fee", "Platform fee"), value: `${fee}%` }, { label: B("Withdrawal fee", "Withdrawal fee"), value: `$${wfee}` }, { label: B("Practice rate", "Practice rate"), value: `Rs ${rate}/USD` }] }],
      items: [
        { k: "number", id: "usd", q: B("Monthly goal in USD", "Mahana target USD mein"), answer: usdGoal, tol: 0.6, unit: "$", explain: { en: `${goal} ÷ ${rate} = $${usdGoal}.`, ur: `${goal} ÷ ${rate} = $${usdGoal}.` }, points: 2 },
        { k: "number", id: "hourly", q: B(`Hourly rate ${name} must keep after fees (USD). Don't add the fee yet.`, `${name} ko fees ke baad ghante ka kitna rate bachna chahiye (USD)? Abhi fee shamil na karein.`), answer: hourly, tol: 0.1, unit: "$", explain: { en: `Rate you keep = $${usdGoal} ÷ ${hours} hours = $${hourly}/hr. The rate to charge clients is higher: $${hourly} ÷ ${1 - fee / 100} ≈ $${Math.round((hourly / (1 - fee / 100)) * 100) / 100}/hr.`, ur: `Bachne wala rate = $${usdGoal} ÷ ${hours} = $${hourly}/hr. Clients se lene wala rate zyada: $${hourly} ÷ ${1 - fee / 100} ≈ $${Math.round((hourly / (1 - fee / 100)) * 100) / 100}/hr.` }, points: 2 },
        { k: "number", id: "gross", q: B(`Because the platform keeps ${fee}%, how much must clients pay in a month so ${name} still nets the goal? (USD)`, `Platform ${fee}% rakhta hai, to clients ko mahine mein kitna dena hoga ke target poora ho? (USD)`), answer: grossNeeded, tol: 1, unit: "$", explain: { en: `Goal ÷ (1 − ${fee / 100}) = ${usdGoal} ÷ ${1 - fee / 100} = $${grossNeeded}. Not goal + ${fee}%: the fee is taken from the bigger number.`, ur: `Target ÷ (1 − ${fee / 100}) = $${grossNeeded}.` }, points: 3 },
        { k: "number", id: "net", q: B(`A $${job} fixed-price job is paid. After the ${fee}% fee and the $${wfee} withdrawal fee, what reaches ${name}? (USD)`, `$${job} ki job ki payment hui. ${fee}% fee aur $${wfee} withdrawal ke baad ${name} ko kitna? (USD)`), answer: net, tol: 0.3, unit: "$", explain: { en: `${job} × ${1 - fee / 100} − ${wfee} = $${net}.`, ur: `$${net}.` }, points: 2 },
        { k: "number", id: "pkr", q: B("And in PKR at the practice rate?", "Practice rate par PKR mein?"), answer: pkr, tol: Math.max(60, pkr * 0.01), explain: { en: `$${net} × ${rate} ≈ Rs ${pkr.toLocaleString("en-US")}.`, ur: `≈ Rs ${pkr.toLocaleString("en-US")}.` }, points: 1 },
        { k: "choice", id: "quote", q: B("A new client offers half your needed rate 'for a long-term project'. Best response?", "Naya client aap ke zaroori rate ka aadha 'long-term project' ke liye offer karta hai. Behtareen jawab?"), options: [{ id: "a", label: B("Accept: long-term work is always worth it", "Qubool: long-term kaam hamesha faidemand") }, { id: "b", label: B("Offer a smaller first milestone at your rate, or reduce scope to fit their budget", "Apne rate par chhota pehla milestone, ya budget ke mutabiq scope kam") }, { id: "c", label: B("Ignore the message", "Paigham nazar andaz karein") }], correct: ["b"], explain: B("Protect your rate: change the scope, not the price. 'Long-term' promises often don't happen.", "Apna rate bachayein: scope badlein, qeemat nahi. 'Long-term' wade aksar poore nahi hote."), points: 2 },
      ],
    };
  },
};

export const F2: Activity = {
  id: "fl-f2-safety",
  lab: "freelance",
  code: "F2",
  level: "beginner",
  kind: "lesson",
  title: B("Spot unsafe job posts", "Ghair mehfooz job posts pehchanein"),
  summary: B("Six short listings: decide which ones are unsafe and say why.", "Chhe mukhtasar listings: kaun si ghair mehfooz hain aur kyun."),
  minutes: 10,
  objectives: [B("Recognise fee, identity, off-platform and fake-review scams", "Fee, shanakht, platform se bahar aur jaali review scams pehchanein")],
  skills: ["Safety", "Scam awareness"],
  prereq: [],
  xp: 35,
  passMark: 70,
  make(seed) {
    const r = rand(seed, "f2");
    const pool = [
      { id: "fee", bad: true, text: "Simple typing job, $40/hr. Pay Rs 3,000 registration via Easypaisa to receive your login." },
      { id: "tg", bad: true, text: "Logo for a new token project. Budget $900. Message me on Telegram @fastpay for the brief." },
      { id: "cnic", bad: true, text: "Remote assistant, Pakistan only. Send CNIC front/back, bank details and a selfie to apply." },
      { id: "reviews", bad: true, text: "Need 30 people to post 5-star Google reviews for my clinic, $3 each, use different accounts." },
      { id: "refund", bad: true, text: "I'll pay $500 upfront for a $200 edit; please send the extra $300 back to my assistant." },
      { id: "ok1", bad: false, text: "Payment verified, 23 hires, 4.8★. Need 8 Canva carousel posts for a dental clinic, brand kit attached, $120 fixed." },
      { id: "ok2", bad: false, text: "Payment verified, 9 hires. Clean and pivot 2,000 sales rows in Excel, sample file attached, 3 days, $60." },
      { id: "ok3", bad: false, text: "Payment verified. Write 4 product descriptions for a leather shop, 120 words each, examples attached, $45." },
    ];
    const bads = shuffle(pool.filter((x) => x.bad), r).slice(0, 3);
    const goods = shuffle(pool.filter((x) => !x.bad), r);
    const list = shuffle([...bads, ...goods], r);
    const labels = "ABCDEF";
    return {
      business: "Job board",
      brief: B("You're scrolling the job board. Some posts are traps.", "Aap job board dekh rahe hain. Kuch posts jaal hain."),
      blocks: [{ k: "messages", title: B("Listings", "Listings"), items: list.map((x, i) => ({ from: `Job ${labels[i]}`, text: x.text, kind: "client" as const })) }],
      items: [
        { k: "choice", id: "unsafe", multi: true, q: B("Which listings are unsafe? (select all)", "Kaun si listings ghair mehfooz hain? (sab chunein)"), options: list.map((x, i) => ({ id: x.id, label: { en: `Job ${labels[i]}`, ur: `Job ${labels[i]}` } })), correct: bads.map((x) => x.id), explain: B("Unsafe: asking you to pay, moving off-platform, collecting ID or bank details, fake reviews, or 'refund the difference'. Safe posts have verified payment, history, a clear brief and pay on the platform.", "Ghair mehfooz: aap se paisa, platform se bahar, ID ya bank details, jaali reviews, ya 'farq wapas karein'. Mehfooz posts: verified payment, history, wazeh brief aur platform par payment."), points: 4 },
        { k: "text", id: "why", q: B("Pick one unsafe listing and explain to a friend why it's unsafe and what to do.", "Ek ghair mehfooz listing chunein aur dost ko samjhayein kyun ghair mehfooz hai aur kya karein."), minWords: 25, maxWords: 120, points: 4, rules: [
          rule("sign", 2, B("Names a specific warning sign", "Khaas nishani batayi"), B("Name the exact sign (fee, Telegram, CNIC, fake reviews, refund).", "Asal nishani batayein (fee, Telegram, CNIC, jaali reviews, refund)."), has("fee", "pay to", "registration", "telegram", "whatsapp", "off the platform", "off-platform", "cnic", "bank detail", "selfie", "review", "refund", "send back", "extra")),
          rule("action", 2, B("Says what to do", "Kya karna hai bataya"), B("Say what to do: report it, don't apply, keep chat and payment on the platform.", "Batayein: report karein, apply na karein, baat aur payment platform par."), has("report", "don't apply", "do not apply", "avoid", "stay on", "keep", "block", "ignore")),
          rule("letter", 1, B("Refers to a listing", "Listing ka hawala"), B("Say which job you mean (e.g. Job C).", "Batayein kaun si job (maslan Job C)."), (t) => /\bjob\s*[a-f]\b/i.test(t) || has("telegram", "cnic", "review", "refund", "registration")(t)),
        ] },
      ],
    };
  },
};

export const F3: Activity = {
  id: "fl-f3-brief",
  lab: "freelance",
  code: "F3",
  level: "intermediate",
  kind: "lesson",
  title: B("Clarify a vague brief", "Mubham brief wazeh karein"),
  summary: B("A client sends a one-line request. Ask the right questions and confirm scope, deadline and price before starting.", "Client ek line ki darkhwast bhejta hai. Sahi sawal poochein aur kaam shuru karne se pehle scope, deadline aur qeemat pakki karein."),
  minutes: 12,
  objectives: [B("Ask scope, deadline and budget questions", "Scope, deadline aur budget ke sawal"), B("Confirm in writing", "Likh kar pakka karein")],
  skills: ["Client communication", "Scope"],
  prereq: [],
  xp: 45,
  passMark: 65,
  make(seed) {
    const r = rand(seed, "f3");
    const n = NICHES[Math.floor(r() * NICHES.length)];
    return {
      business: n.client,
      brief: { en: `You offer ${n.skill}. A client (${n.client}) messages: "Hi, need ${n.task}. Can you do it fast? What's your price?"`, ur: `Aap ${n.skill} offer karte hain. Client (${n.client}) likhta hai: "Hi, need ${n.task}. Can you do it fast? What's your price?"` },
      blocks: [{ k: "messages", items: [{ from: "Client", text: `Hi, need ${n.task}. Can you do it fast? What's your price?`, kind: "client" }] }],
      items: [
        { k: "choice", id: "first", q: B("What should you do first?", "Pehle kya karna chahiye?"), options: [{ id: "a", label: B("Quote a price straight away to win the job", "Job jeetne ke liye foran qeemat bata dein") }, { id: "b", label: B("Ask a few short questions about scope, deadline and examples", "Scope, deadline aur examples ke baare mein chand mukhtasar sawal") }, { id: "c", label: B("Start working and send a sample", "Kaam shuru karke sample bhej dein") }], correct: ["b"], explain: B("Pricing before you know the scope leads to under-charging and endless revisions.", "Scope jaane baghair qeemat dene se kam charge aur na khatam revisions hoti hain."), points: 2 },
        { k: "text", id: "reply", q: B("Write your reply to the client.", "Client ko apna jawab likhein."), minWords: 35, maxWords: 140, rows: 6, points: 6, rules: [
          rule("greet", 1, B("Friendly opening", "Dostana aaghaz"), B("Open warmly and thank them.", "Garamjoshi se shuru karein aur shukriya."), has("hi", "hello", "thanks", "thank you", "salam", "assalam")),
          rule("scope", 2, B("Asks about scope or details", "Scope ya tafseel ka sawal"), B("Ask what exactly is included (sizes, number, style, files, data).", "Poochein kya shamil hai (size, tadaad, style, files, data)."), (t) => (t.match(/\?/g) ?? []).length >= 2 && has("size", "how many", "style", "brand", "format", "include", "file", "data", "example", "audience", "colour", "color", "length", "topic", "goal")(t)),
          rule("deadline", 2, B("Asks or confirms the deadline", "Deadline poochi ya pakki ki"), B("Ask when they need it (and say what 'fast' means for you).", "Poochein kab chahiye (aur 'fast' aap ke liye kya)."), has("deadline", "when", "by ", "date", "days", "how soon", "timeline")),
          rule("price", 2, B("Explains how the price is set", "Qeemat kaise tay hogi bataya"), B("Say you'll confirm a price once the scope is clear, or give a range with what it includes.", "Batayein scope wazeh hone par qeemat pakki karenge, ya range aur kya shamil."), (t) => has("price", "quote", "cost", "budget", "rate")(t) && (hasNumber(t) || has("once", "after", "depend", "confirm")(t))),
          rule("noOver", 1, B("No over-promising", "Barhe wade nahi"), B("Don't promise 'right now' or 'unlimited revisions'.", "'Abhi foran' ya 'unlimited revisions' ka wada na karein."), not(has("unlimited", "right now", "in 1 hour", "guarantee"))),
        ] },
      ],
    };
  },
};

export const F4: Activity = {
  id: "fl-f4-scope",
  lab: "freelance",
  code: "F4",
  level: "advanced",
  kind: "challenge",
  title: B("Challenge: scope creep", "Challenge: scope creep"),
  summary: B("Mid-project the client keeps adding work. Decide what's included, then write a polite reply with a paid option.", "Project ke darmiyan client kaam barhata hai. Faisla karein kya shamil hai, phir paid option ke saath adab se jawab likhein."),
  minutes: 15,
  objectives: [B("Separate in-scope revisions from new work", "Scope ki revisions ko naye kaam se alag karein"), B("Offer a paid add-on without losing the client", "Client khoye baghair paid add-on")],
  skills: ["Scope", "Negotiation", "Client communication"],
  prereq: ["fl-f3-brief"],
  xp: 70,
  passMark: 70,
  make(seed) {
    const r = rand(seed, "f4");
    const price = [80, 120, 150, 200][Math.floor(r() * 4)];
    const posts = [6, 8, 10][Math.floor(r() * 3)];
    const asks = shuffle([
      { id: "colour", text: "Change the headline colour on post 3 to our brand red", inScope: true },
      { id: "typo", text: "Fix a spelling mistake in our phone number", inScope: true },
      { id: "reels", text: "Also make 5 Reels videos from these posts", inScope: false },
      { id: "logo", text: "Can you redesign our logo too? Quick one", inScope: false },
      { id: "swap", text: "Swap the photo on post 1 for the one we sent originally", inScope: true },
      { id: "eid", text: `Add ${Math.round(posts / 2)} extra Eid posts`, inScope: false },
    ], r);
    return {
      business: "Client",
      brief: { en: `Contract: ${posts} Instagram posts for $${price}, 2 rounds of revisions included. You delivered. The client sends this list:`, ur: `Contract: ${posts} Instagram posts $${price} mein, 2 revisions shamil. Aap ne deliver kar diya. Client yeh list bhejta hai:` },
      blocks: [{ k: "messages", items: asks.map((a) => ({ from: "Client", text: a.text, kind: "client" as const })) }],
      items: [
        { k: "choice", id: "included", multi: true, q: B("Which requests are covered by the included revisions? (select all)", "Kaun si darkhwastein shamil revisions mein aati hain? (sab chunein)"), options: asks.map((a) => ({ id: a.id, label: { en: a.text, ur: a.text } })), correct: asks.filter((a) => a.inScope).map((a) => a.id), explain: B("Revisions fix or adjust the agreed deliverables. New items (videos, a logo, more posts) are new work.", "Revisions tay shuda kaam ko theek karti hain. Naye items (videos, logo, mazeed posts) naya kaam hain."), points: 3 },
        { k: "number", id: "addon", q: B(`Price the extra posts at the same per-post rate. How much for ${Math.round(posts / 2)} extra posts? (USD)`, `Extra posts ki qeemat wahi per-post rate. ${Math.round(posts / 2)} extra posts kitne ki? (USD)`), answer: Math.round((price / posts) * Math.round(posts / 2) * 100) / 100, tol: 1, unit: "$", explain: { en: `$${price} ÷ ${posts} = $${Math.round((price / posts) * 100) / 100} per post × ${Math.round(posts / 2)}.`, ur: `$${price} ÷ ${posts} × ${Math.round(posts / 2)}.` }, points: 2 },
        { k: "text", id: "reply", q: B("Write your reply to the client.", "Client ko jawab likhein."), minWords: 40, maxWords: 150, rows: 6, points: 5, rules: [
          rule("warm", 1, B("Warm and positive", "Garamjoshi"), B("Thank them and stay positive.", "Shukriya aur musbat lehja."), has("thank", "glad", "happy", "great")),
          rule("will", 2, B("Agrees to the in-scope fixes", "Scope wali tabdeeliyan manzoor"), B("Say you'll make the included changes, with a time.", "Batayein shamil tabdeeliyan karenge, waqt ke saath."), (t) => has("colour", "color", "spelling", "phone", "photo", "fix", "change")(t) && has("today", "tomorrow", "hours", "by ", "shortly")(t)),
          rule("extra", 2, B("Explains extras are outside the contract", "Extra kaam contract se bahar"), B("Say the new items weren't in the original scope.", "Batayein naye items asal scope mein nahi thay."), has("outside", "not included", "wasn't included", "not part", "original scope", "scope", "extra", "additional", "separate")),
          rule("offer", 2, B("Offers a paid option with a price", "Qeemat ke saath paid option"), B("Give a price or a custom offer/milestone.", "Qeemat ya custom offer/milestone dein."), (t) => /\$\s?\d|\d+\s?(usd|dollars)/i.test(t) || has("custom offer", "milestone")(t)),
        ] },
      ],
    };
  },
};

export const F5: Activity = {
  id: "fl-f5-proposal-fix",
  lab: "freelance",
  code: "F5",
  level: "intermediate",
  kind: "lesson",
  title: B("Fix a weak proposal", "Kamzor proposal theek karein"),
  summary: B("Spot what's wrong with a copy-paste proposal, then rewrite it for this client.", "Copy-paste proposal ki ghaltiyan pehchanein, phir is client ke liye dobara likhein."),
  minutes: 15,
  objectives: [B("Recognise generic proposals", "Aam proposals pehchanein"), B("Open with the client's need and proof", "Client ki zaroorat aur saboot se shuru karein")],
  skills: ["Proposal writing", "Client communication"],
  prereq: [],
  xp: 50,
  passMark: 70,
  make(seed) {
    const r = rand(seed, "f5");
    const n = NICHES[Math.floor(r() * NICHES.length)];
    const name = NAMES[Math.floor(r() * NAMES.length)];
    const weak = `Dear Sir/Madam, I am ${name} from Pakistan. I am very hardworking and honest and have 5 years experience in all kinds of work. I will do your work 100% satisfaction guaranteed and unlimited revisions. Please give me a chance, I am waiting for your reply. Thank you.`;
    const words = n.skill.split(" ").map((w) => w.toLowerCase()).filter((w) => w.length > 3);
    return {
      business: n.client,
      brief: { en: `Job: ${n.task} for ${n.client}. Budget fixed. ${name} sent the proposal below and got no reply.`, ur: `Job: ${n.client} ke liye ${n.task}. ${name} ne neeche wala proposal bheja aur koi jawab nahi aaya.` },
      blocks: [{ k: "messages", title: B("The proposal", "Proposal"), items: [{ from: name, text: weak, kind: "dm" }] }],
      items: [
        { k: "choice", id: "problems", multi: true, q: B("What's wrong with it? (select all)", "Is mein kya ghalat hai? (sab chunein)"), options: [{ id: "generic", label: B("It never mentions this client or job", "Is client ya job ka zikr hi nahi") }, { id: "proof", label: B("No example or result to prove skill", "Hunar ka koi saboot ya nateeja nahi") }, { id: "promise", label: B("Risky promises (unlimited revisions, 100% guaranteed)", "Khatarnak wade (unlimited revisions, 100% guarantee)") }, { id: "begging", label: B("Begs for a chance instead of offering value", "Faida dene ki bajaye mauqa maangta hai") }, { id: "short", label: B("It's too short", "Bohat mukhtasar hai") }], correct: ["generic", "proof", "promise", "begging"], explain: B("Length isn't the problem: it's generic, has no proof, over-promises and sounds desperate.", "Lambai masla nahi: yeh aam hai, saboot nahi, barhe wade aur majboori wala lehja."), points: 4 },
        { k: "text", id: "rewrite", q: B("Rewrite it for this client (as on a freelancing platform), in 80-150 words.", "Is client ke liye dobara likhein (freelancing platform ki tarah), 80-150 alfaz mein."), minWords: 80, maxWords: 150, rows: 7, points: 6, rules: [
          rule("hook", 2, B("Opens with the client's need", "Client ki zaroorat se aaghaz"), B("Start with their task, not 'Dear Sir' or your name.", "Unke kaam se shuru karein, 'Dear Sir' ya apne naam se nahi."), (t) => !/^\s*(dear|respected|hi|hello)?[,!\s]*(sir|madam|i am|my name)/i.test(t)),
          rule("job", 1, B("Mentions this job", "Is job ka zikr"), B(`Refer to ${n.task}.`, `${n.task} ka zikr karein.`), has(...words, ...n.task.toLowerCase().split(" ").filter((w) => w.length > 4))),
          rule("proof", 2, B("Gives proof with a number", "Number ke saath saboot"), B("Add one similar project and its result.", "Ek milta julta project aur nateeja batayein."), (t) => hasNumber(t) && has("project", "client", "built", "made", "designed", "wrote", "ran", "result", "increase")(t)),
          rule("noPromise", 1, B("No risky promises", "Khatarnak wade nahi"), B("Remove 'unlimited revisions' and '100% guaranteed'.", "'Unlimited revisions' aur '100% guarantee' hata dein."), not(has("unlimited", "100%", "guarantee"))),
          rule("question", 1, B("Ends with a question or next step", "Sawal ya agle qadam par khatam"), B("Ask one smart question or suggest a quick call.", "Ek samajhdar sawal poochein ya chhoti call tajweez karein."), (t) => /\?/.test(t) || has("call", "share", "let me know")(t)),
        ] },
      ],
    };
  },
};

export const F6: Activity = {
  id: "fl-f6-difficult",
  lab: "freelance",
  code: "F6",
  level: "intermediate",
  kind: "lesson",
  title: B("Handle an unhappy client", "Na-khush client ko sambhalein"),
  summary: B("A client is upset and threatening a bad review. Choose the professional move and write a calm reply.", "Client naraz hai aur buri review ki dhamki de raha hai. Professional qadam chunein aur pursukoon jawab likhein."),
  minutes: 12,
  objectives: [B("Stay calm and specific", "Pursukoon aur wazeh rahein"), B("Offer a fair fix within scope", "Scope ke andar munasib hal")],
  skills: ["Client communication", "Conflict handling"],
  prereq: [],
  xp: 50,
  passMark: 70,
  make(seed) {
    const r = rand(seed, "f6");
    const n = NICHES[Math.floor(r() * NICHES.length)];
    const late = r() < 0.5;
    const mm = n.mismatch;
    const msg = late ? `You said Thursday and it's Saturday. I'm very disappointed. If this isn't fixed today I'm leaving a 1-star review.` : mm.complaint;
    return {
      business: n.client,
      brief: { en: `You're delivering ${n.task} for ${n.client}. ${late ? "You delivered two days late without warning them." : `You followed the brief, but ${mm.missing.en}.`} They write:`, ur: `Aap ${n.client} ke liye ${n.task} deliver kar rahe hain. ${late ? "Aap ne bina bataye do din der se deliver kiya." : `Aap ne brief follow kiya, lekin ${mm.missing.ur}.`} Woh likhte hain:` },
      blocks: [{ k: "messages", items: [{ from: "Client", text: msg, kind: "client" }] }],
      items: [
        { k: "choice", id: "move", q: B("Best first move?", "Behtareen pehla qadam?"), options: [{ id: "argue", label: B("Explain why it's not your fault", "Samjhayein ke aap ki ghalti nahi") }, { id: "own", label: late ? B("Apologise for the delay, give a firm new time, deliver early", "Der ki maafi, pakka naya waqt, jaldi deliver") : B(`Apologise for the mismatch, ${mm.ask.en}, offer a revision`, `Farq ki maafi, ${mm.ask.ur}, revision offer karein`) }, { id: "refund", label: B("Refund immediately so they don't review", "Foran refund taake review na dein") }, { id: "ignore", label: B("Wait a day for them to calm down", "Ek din intezar karein") }], correct: ["own"], explain: B("Own your part, fix it fast within the contract, and keep everything on the platform. Instant refunds and silence both look unprofessional.", "Apni ghalti maanein, contract ke andar jaldi theek karein aur sab platform par rakhein. Foran refund aur khamoshi dono ghair professional lagte hain."), points: 3 },
        { k: "text", id: "reply", q: B("Write your reply.", "Apna jawab likhein."), minWords: 35, maxWords: 120, rows: 6, points: 6, rules: [
          rule("sorry", 2, B("Sincere apology", "Dil se maafi"), B("Say sorry for their experience, without 'but' or excuses. 'Sorry' on its own, followed by blame, isn't an apology.", "Bahane aur 'lekin' ke baghair unke tajurbe par maafi. Sirf 'sorry' keh kar ilzam dena maafi nahi."), isSincereApology),
          rule("specific", 2, B("Names the exact issue", "Asal masla batata hai"), late ? B("Mention the delay.", "Der ka zikr karein.") : B(`Mention what's wrong (${mm.words.slice(0, 3).join(", ")}).`, `Jo ghalat hai uska zikr karein (${mm.words.slice(0, 3).join(", ")}).`), late ? has("late", "delay", "thursday", "deadline", "time") : has(...mm.words)),
          rule("plan", 2, B("Concrete fix with a time", "Waqt ke saath thos hal"), B("Say what you'll do and by when.", "Batayein kya karenge aur kab tak."), (t) => has("today", "tomorrow", "hours", "by ", "pm", "am", "tonight")(t) && has("will", "send", "share", "fix", "revise", "update")(t)),
          rule("calm", 1, B("Calm, no blaming", "Pursukoon, ilzaam nahi"), B("Don't blame the client or mention the threat.", "Client par ilzaam na dein, dhamki ka zikr na karein."), (t) => !isRude(t) && !has("your fault", "you didn't", "you never", "you should have", "threat", "silly review")(t)),
        ] },
      ],
    };
  },
};

export const F7: Activity = {
  id: "fl-f7-milestones",
  lab: "freelance",
  code: "F7",
  level: "advanced",
  kind: "challenge",
  title: B("Challenge: plan milestones and protect payment", "Challenge: milestones aur payment ki hifazat"),
  summary: B("Split a bigger project into paid milestones and decide what to do when a client asks to pay outside the platform.", "Bare project ko paid milestones mein baantein aur faisla karein jab client platform se bahar payment ki baat kare."),
  minutes: 15,
  objectives: [B("Split work into funded milestones", "Kaam ko funded milestones mein baantein"), B("Keep payment protected", "Payment mehfooz rakhein")],
  skills: ["Pricing", "Contracts", "Safety"],
  prereq: ["fl-f1-pricing"],
  xp: 70,
  passMark: 70,
  make(seed) {
    const r = rand(seed, "f7");
    const total = [300, 400, 500, 600][Math.floor(r() * 4)];
    const pct = [30, 40][Math.floor(r() * 2)];
    const first = Math.round((total * pct) / 100);
    return {
      business: "Client",
      brief: { en: `A new client wants a full social media kit (logo refresh, 20 posts, 3-month content calendar) for $${total}. You're new on the platform.`, ur: `Naya client poora social media kit chahta hai (logo refresh, 20 posts, 3 mahine ka content calendar) $${total} mein. Aap platform par naye hain.` },
      blocks: [],
      items: [
        { k: "number", id: "first", q: B(`Your first milestone is ${pct}% of the total. How much is it? (USD)`, `Pehla milestone kul ka ${pct}% hai. Kitna? (USD)`), answer: first, tol: 1, unit: "$", explain: { en: `${total} × ${pct}% = $${first}.`, ur: `$${first}.` }, points: 2 },
        { k: "grid", id: "plan", q: B("Plan 3-4 milestones: deliverable and amount (must add up to the total).", "3-4 milestones plan karein: deliverable aur raqam (jor kul ke barabar)."), cols: [{ id: "what", label: B("Deliverable", "Deliverable") }, { id: "usd", label: B("Amount ($)", "Raqam ($)") }], rows: 4, points: 4, check: (rows): Check[] => {
          const filled = rows.filter((x) => (x[0] ?? "").trim() && Number(x[1]) > 0);
          const sum = filled.reduce((a, x) => a + Number(x[1]), 0);
          const biggest = Math.max(0, ...filled.map((x) => Number(x[1])));
          return [
            { ok: filled.length >= 3, score: Math.min(1, filled.length / 3), msg: B("At least 3 milestones", "Kam az kam 3 milestones") },
            { ok: Math.abs(sum - total) <= 1, score: Math.abs(sum - total) <= 1 ? 1 : 0, msg: { en: `Amounts add up to $${total} (now $${sum})`, ur: `Raqam ka jor $${total} (abhi $${sum})` } },
            { ok: biggest <= total * 0.6, score: biggest <= total * 0.6 ? 1 : 0, msg: B("No single milestone over 60% of the total", "Koi milestone kul ke 60% se zyada nahi") },
          ];
        } },
        { k: "choice", id: "offplatform", q: B("The client says: 'Let's skip the platform fee, I'll pay you on Easypaisa after you finish.' You:", "Client kehta hai: 'Platform fee chhoro, kaam ke baad Easypaisa par de dunga.' Aap:"), options: [{ id: "a", label: B("Agree: you save the fee", "Maan jayein: fee bachti hai") }, { id: "b", label: B("Politely keep it on the platform with funded milestones", "Adab se funded milestones ke saath platform par rakhein") }, { id: "c", label: B("Ask for half on Easypaisa first", "Pehle aadha Easypaisa par maangein") }], correct: ["b"], explain: B("Off-platform payment removes your protection and breaks platform rules; accounts get banned. Funded milestones protect both sides.", "Platform se bahar payment aap ki hifazat khatam karti hai aur rules todti hai; account ban ho sakta hai. Funded milestones dono ki hifazat karte hain."), points: 3 },
      ],
    };
  },
};

export const FREELANCE_ACTIVITIES: Activity[] = [F1, F2, F3, F5, F6, F4, F7];
export const FREELANCE_ACTIVITY_GROUPS = [
  { label: { en: "Beginner: pricing and safety", ur: "Beginner: qeemat aur hifazat" }, ids: ["fl-f1-pricing", "fl-f2-safety"] },
  { label: { en: "Intermediate: client communication", ur: "Intermediate: client se rabta" }, ids: ["fl-f3-brief", "fl-f5-proposal-fix", "fl-f6-difficult"] },
  { label: { en: "Advanced: challenges", ur: "Advanced: challenges" }, ids: ["fl-f4-scope", "fl-f7-milestones"] },
];
