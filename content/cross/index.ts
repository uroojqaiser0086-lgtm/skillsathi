// Cross-course project: "Build a Business with SkillSathi". One small fictional Pakistani business
// (picked from the learner's seed) runs through all four courses: brand and design (Canva),
// pricing and profit (Excel), launch marketing (Social Media), and selling services (Freelancing),
// ending in a one-page business plan. Everything is marked by explicit rules.
import { shuffle } from "@/lib/lab/random";
import type { Activity, Check } from "@/lib/activity/types";
import { B, countWords, has, hasNumber, not, rule } from "@/lib/activity/grade";
import { hash32, rng } from "@/lib/lab/random";

const rand = (seed: number, salt: string) => rng(hash32(`cx:${salt}:${seed}`));
type Biz = { id: string; name: string; city: string; what: string; product: string; customer: string; unitCost: number; fixed: number; words: string[] };
const BIZ: Biz[] = [
  { id: "chai", name: "Dhaaba Chai Co.", city: "Lahore", what: "a chai and paratha kiosk near a university", product: "a doodh patti and paratha deal", customer: "university students between classes", unitCost: 95, fixed: 85000, words: ["chai", "paratha", "student", "class"] },
  { id: "crochet", name: "Phool Crochet", city: "Hyderabad", what: "a home-based crochet gifts brand", product: "crochet flower bouquets", customer: "students and young professionals buying gifts", unitCost: 650, fixed: 30000, words: ["crochet", "gift", "bouquet", "flower"] },
  { id: "tuition", name: "Concept Tuition", city: "Rawalpindi", what: "an O/A-level maths tuition service", product: "monthly maths tuition", customer: "parents of O and A level students", unitCost: 1500, fixed: 60000, words: ["tuition", "maths", "math", "exam", "grade"] },
  { id: "spice", name: "Masala Dabba", city: "Karachi", what: "a home-made spice mix brand sold online", product: "biryani and karahi masala packs", customer: "busy home cooks and hostel students", unitCost: 210, fixed: 45000, words: ["masala", "spice", "biryani", "karahi", "cook"] },
  { id: "bike", name: "Pedal Fix", city: "Islamabad", what: "a doorstep bicycle repair service", product: "a full bicycle tune-up", customer: "students and weekend cyclists", unitCost: 700, fixed: 50000, words: ["bike", "bicycle", "cycle", "repair", "tune"] },
];
export const pickBusiness = (seed: number) => BIZ[seed % BIZ.length];
const pk = (n: number) => `Rs ${Math.round(n).toLocaleString("en-US")}`;
/** One business for the whole project: every step uses the same seed base (variant 0 of the capstone). */
const bizSeed = (seed: number) => seed;

function lum(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return Math.round(((x + 0.05) / (y + 0.05)) * 10) / 10;
};

export const C1: Activity = {
  id: "cx-c1-brand",
  lab: "cross",
  code: "P1",
  level: "intermediate",
  kind: "lesson",
  title: B("Step 1: Brand and offer (Canva)", "Qadam 1: Brand aur offer (Canva)"),
  summary: B("Choose readable brand colours, a clear offer and a tagline for your business.", "Apne business ke liye parhne layak rang, wazeh offer aur tagline chunein."),
  minutes: 15,
  objectives: [B("Pick colours with enough contrast", "Kaafi contrast wale rang chunein"), B("Write a specific offer and CTA", "Wazeh offer aur CTA likhein")],
  skills: ["Branding", "Contrast", "Copywriting"],
  prereq: [],
  xp: 50,
  passMark: 70,
  make(seed) {
    const b = pickBusiness(bizSeed(seed));
    const r = rand(seed, "c1");
    const pairs = shuffle([
      ["#1f3b2d", "#f7efe2"],
      ["#f4c542", "#ffffff"],
      ["#0b3954", "#ffd166"],
      ["#e76f51", "#f4a261"],
    ], r);
    const ratios = pairs.map(([a, c]) => contrast(a, c));
    const ok = pairs.map((_, i) => String(i)).filter((i) => ratios[Number(i)] >= 4.5);
    return {
      business: b.name,
      brief: { en: `You're starting ${b.name}, ${b.what} in ${b.city}, selling ${b.product} to ${b.customer}. First, the brand.`, ur: `Aap ${b.city} mein ${b.name} shuru kar rahe hain: ${b.what}, ${b.customer} ko ${b.product} bechne ke liye. Pehle brand.` },
      blocks: [{ k: "table", title: B("Colour pairs (text on background)", "Rang ke jore (background par text)"), head: ["Pair", "Text", "Background", "Contrast ratio"], rows: pairs.map(([a, c], i) => [`${i + 1}`, a, c, `${ratios[i]}:1`]) }],
      items: [
        { k: "choice", id: "pairs", multi: true, q: B("Which pairs are readable for normal-size text (WCAG 4.5:1 or more)? Select all.", "Normal text ke liye kaun se jore parhne layak hain (WCAG 4.5:1 ya zyada)? Sab chunein."), options: pairs.map((_, i) => ({ id: String(i), label: { en: `Pair ${i + 1}`, ur: `Jora ${i + 1}` } })), correct: ok, explain: B("4.5:1 is the minimum for body text. Yellow on white or two warm oranges look nice but are hard to read, especially on phones in sunlight.", "Body text ke liye 4.5:1 kam az kam hai. Safed par peela ya do naranji achhe lagte hain lekin dhoop mein phone par parhna mushkil."), points: 3 },
        { k: "choice", id: "fonts", q: B("Best font plan for posts and the menu/price list?", "Posts aur menu/price list ke liye behtareen font plan?"), options: [{ id: "a", label: B("One bold font for headlines, one simple font for body text", "Headlines ke liye ek bold font, body ke liye ek saada") }, { id: "b", label: B("A different decorative font on every post", "Har post par alag decorative font") }, { id: "c", label: B("Script font everywhere so it looks premium", "Har jagah script font taake premium lage") }], correct: ["a"], explain: B("Two fonts used consistently make a brand recognisable and readable.", "Do fonts mustaqil istemal se brand pehchana jata hai aur parhna aasaan."), points: 2 },
        { k: "text", id: "offer", q: B("Write your launch tagline and offer (2-3 lines) with a call to action.", "Launch tagline aur offer likhein (2-3 lines) call to action ke saath."), minWords: 12, maxWords: 50, rows: 4, points: 5, rules: [
          rule("product", 2, B("Says what you sell", "Batata hai kya bechte hain"), B(`Mention your product (${b.product}).`, `Apna product batayein (${b.product}).`), has(...b.words)),
          rule("number", 2, B("Offer is specific (price, % or quantity)", "Offer wazeh (qeemat, % ya tadaad)"), B("Add a number: a price, a discount or a deal size.", "Number dein: qeemat, discount ya deal."), hasNumber),
          rule("cta", 2, B("Clear call to action", "Wazeh call to action"), B("Tell people what to do: order, DM, visit, book, WhatsApp.", "Batayein kya karein: order, DM, visit, book, WhatsApp."), has("order", "dm", "visit", "book", "whatsapp", "call", "message", "shop", "buy", "enrol", "register")),
          rule("noHype", 1, B("No empty hype", "Khokhla hype nahi"), B("Drop 'best in Pakistan' or 'world class' unless you can prove it.", "'Pakistan ka best' ya 'world class' hata dein jab tak saabit na ho."), not(has("best in pakistan", "world class", "number 1", "no.1", "#1 in"))),
        ] },
      ],
    };
  },
};

export const C2: Activity = {
  id: "cx-c2-numbers",
  lab: "cross",
  code: "P2",
  level: "intermediate",
  kind: "lesson",
  title: B("Step 2: Price and profit (Excel)", "Qadam 2: Qeemat aur munafa (Excel)"),
  summary: B("Set a price from your costs, then find your margin, break-even point and monthly profit.", "Laagat se qeemat tay karein, phir margin, break-even aur mahana munafa nikalein."),
  minutes: 18,
  objectives: [B("Price from cost and margin", "Laagat aur margin se qeemat"), B("Break-even and profit", "Break-even aur munafa")],
  skills: ["Pricing", "Break-even", "Profit"],
  prereq: [],
  xp: 55,
  passMark: 70,
  make(seed) {
    const b = pickBusiness(bizSeed(seed));
    const r = rand(seed, "c2");
    const cost = Math.round(b.unitCost * (0.9 + r() * 0.2));
    const markup = [40, 50, 60][Math.floor(r() * 3)];
    const price = Math.round(cost * (1 + markup / 100));
    const fixed = Math.round(b.fixed * (0.9 + r() * 0.2) / 1000) * 1000;
    const unitProfit = price - cost;
    const be = Math.ceil(fixed / unitProfit);
    const sales = Math.round(be * (1.2 + r() * 0.5));
    const profit = sales * unitProfit - fixed;
    const marginPct = Math.round((unitProfit / price) * 1000) / 10;
    return {
      business: b.name,
      brief: { en: `${b.name}: each ${b.product.replace(/s$/, "")} costs ${pk(cost)} to make. Monthly fixed costs (rent, phone, packaging stock, your stipend) are ${pk(fixed)}. You want a ${markup}% markup on cost.`, ur: `${b.name}: har unit ki laagat ${pk(cost)}. Mahana fixed kharche ${pk(fixed)}. Aap laagat par ${markup}% markup chahte hain.` },
      blocks: [{ k: "metrics", items: [{ label: B("Cost per unit", "Fi unit laagat"), value: pk(cost) }, { label: B("Markup on cost", "Laagat par markup"), value: `${markup}%` }, { label: B("Fixed costs / month", "Fixed kharche / mahina"), value: pk(fixed) }, { label: B("Expected sales / month", "Mutawaqqa sales / mahina"), value: String(sales) }] }],
      items: [
        { k: "number", id: "price", q: B("Selling price (Rs, round to the nearest rupee)", "Bechne ki qeemat (Rs)"), answer: price, tol: 1, explain: { en: `Cost × (1 + ${markup}%) = ${cost} × ${1 + markup / 100} ≈ ${price}. In Excel: =ROUND(B2*(1+B3),0).`, ur: `Laagat × (1 + ${markup}%) ≈ ${price}.` }, points: 2 },
        { k: "number", id: "margin", q: B("Profit margin as % of the price (1 decimal)", "Qeemat ka munafa margin % (1 decimal)"), answer: marginPct, tol: 0.2, unit: "%", explain: { en: `(Price − cost) ÷ price = ${unitProfit} ÷ ${price} = ${marginPct}%. Markup is on cost; margin is on price, so margin is always smaller.`, ur: `(Qeemat − laagat) ÷ qeemat = ${marginPct}%. Markup laagat par, margin qeemat par.` }, points: 2 },
        { k: "number", id: "be", q: B("Break-even: how many units a month to cover fixed costs?", "Break-even: fixed kharche poore karne ke liye mahana kitne units?"), answer: be, tol: 0, explain: { en: `Fixed ÷ profit per unit = ${fixed} ÷ ${unitProfit} = ${(fixed / unitProfit).toFixed(1)}, rounded UP to ${be} (you can't sell part of a unit). Excel: =ROUNDUP(B4/(B1-B2),0).`, ur: `Fixed ÷ fi unit munafa, upar round = ${be}.` }, points: 3 },
        { k: "number", id: "profit", q: B("Monthly profit at the expected sales (Rs)", "Mutawaqqa sales par mahana munafa (Rs)"), answer: profit, tol: Math.max(2, Math.abs(profit) * 0.005), explain: { en: `${sales} × ${unitProfit} − ${fixed} = ${pk(profit)}.`, ur: `${sales} × ${unitProfit} − ${fixed} = ${pk(profit)}.` }, points: 2 },
        { k: "choice", id: "discount", q: B("A friend says: 'Launch with 30% off to get customers.' What happens to your break-even?", "Dost kehta hai: '30% off ke saath launch karo.' Break-even ka kya hoga?"), options: [{ id: "up", label: B("It goes up a lot: each sale earns much less", "Bohat barh jata hai: har sale par kam munafa") }, { id: "same", label: B("Stays the same: fixed costs don't change", "Wahi rehta hai: fixed kharche nahi badalte") }, { id: "down", label: B("Goes down: more customers", "Kam hota hai: zyada customers") }], correct: [price * 0.7 - cost <= 0 ? "up" : "up"], explain: { en: `At 30% off the price is ${pk(price * 0.7)}, leaving ${pk(price * 0.7 - cost)} per unit${price * 0.7 - cost <= 0 ? " (a loss on every sale!)" : ""}. Use a small, time-limited offer or a bundle instead.`, ur: `30% off par qeemat ${pk(price * 0.7)}, fi unit ${pk(price * 0.7 - cost)} bachta hai. Chhota, waqt-mehdood offer ya bundle behtar.` }, points: 2 },
      ],
    };
  },
};

export const C3: Activity = {
  id: "cx-c3-launch",
  lab: "cross",
  code: "P3",
  level: "intermediate",
  kind: "lesson",
  title: B("Step 3: Launch plan (Social media)", "Qadam 3: Launch plan (Social media)"),
  summary: B("Pick the right channel, estimate sales from a small ad, and plan your first week of posts.", "Sahi channel chunein, chhote ad se sales ka andaza lagayein aur pehle hafte ki posts plan karein."),
  minutes: 18,
  objectives: [B("Estimate results from reach", "Reach se nataij ka andaza"), B("Plan a varied first week", "Mukhtalif pehla hafta plan")],
  skills: ["Channel choice", "Funnel maths", "Content planning"],
  prereq: [],
  xp: 55,
  passMark: 70,
  make(seed) {
    const b = pickBusiness(bizSeed(seed));
    const r = rand(seed, "c3");
    const budget = [3000, 5000, 8000][Math.floor(r() * 3)];
    const cpm = [180, 220, 260][Math.floor(r() * 3)];
    const ctr = [1.2, 1.5, 1.8][Math.floor(r() * 3)];
    const cvr = [3, 4, 5][Math.floor(r() * 3)];
    const reach = Math.round((budget / cpm) * 1000);
    const clicks = Math.round(reach * (ctr / 100));
    const orders = Math.round(clicks * (cvr / 100));
    const channel = b.id === "tuition" ? "fb" : b.id === "bike" ? "maps" : "ig";
    const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return {
      business: b.name,
      brief: { en: `${b.name} launches next week in ${b.city}. Customers: ${b.customer}. You have ${pk(budget)} for one small boosted post (practice only: nothing is posted).`, ur: `${b.name} agle hafte ${b.city} mein launch. Customers: ${b.customer}. Ek chhoti boosted post ke liye ${pk(budget)} (sirf practice).` },
      blocks: [{ k: "metrics", items: [{ label: B("Budget", "Budget"), value: pk(budget) }, { label: B("Cost per 1,000 views (CPM)", "Fi 1,000 views (CPM)"), value: pk(cpm) }, { label: B("Expected click rate", "Mutawaqqa click rate"), value: `${ctr}%` }, { label: B("Clicks that order", "Order karne wale clicks"), value: `${cvr}%` }] }],
      items: [
        { k: "choice", id: "channel", q: B("Where should most of the launch effort go?", "Launch ki zyada koshish kahan?"), options: [{ id: "ig", label: B("Instagram (Reels + stories) with WhatsApp for orders", "Instagram (Reels + stories) aur orders ke liye WhatsApp") }, { id: "fb", label: B("Facebook groups and pages parents follow, plus WhatsApp", "Walidain wale Facebook groups aur pages, plus WhatsApp") }, { id: "maps", label: B("Google Maps listing and local community groups", "Google Maps listing aur local community groups") }, { id: "li", label: B("LinkedIn articles", "LinkedIn articles") }], correct: [channel], explain: B("Go where your customer already is: young buyers on Instagram, parents in Facebook groups, local services on Maps and neighbourhood groups.", "Wahan jayein jahan customer pehle se hai: naujawan Instagram par, walidain Facebook groups mein, local services Maps aur mohalla groups mein."), points: 2 },
        { k: "number", id: "reach", q: B("How many views will the budget buy? (budget ÷ CPM × 1,000)", "Budget se kitne views? (budget ÷ CPM × 1,000)"), answer: reach, tol: Math.max(5, reach * 0.01), explain: { en: `${budget} ÷ ${cpm} × 1,000 ≈ ${reach.toLocaleString("en-US")}.`, ur: `≈ ${reach}.` }, points: 2 },
        { k: "number", id: "orders", q: B("Expected orders (views × click rate × order rate, rounded)", "Mutawaqqa orders (views × click rate × order rate)"), answer: orders, tol: 1, explain: { en: `${reach} × ${ctr}% = ${clicks} clicks; × ${cvr}% ≈ ${orders} orders. Small budgets give small numbers: plan organic posts too.`, ur: `${clicks} clicks × ${cvr}% ≈ ${orders} orders.` }, points: 2 },
        { k: "grid", id: "week", q: B("Plan launch week: day, post idea, format (one row per post, 4-7 posts).", "Launch hafta: din, post idea, format (har post ki ek row, 4-7 posts)."), cols: [{ id: "day", label: B("Day", "Din"), options: DAYS }, { id: "idea", label: B("Post idea", "Post idea") }, { id: "format", label: B("Format", "Format"), options: ["Reel", "Carousel", "Story", "Photo", "Live"] }], rows: 7, points: 4, check: (rows): Check[] => {
          const filled = rows.filter((x) => (x[1] ?? "").trim());
          const days = new Set(filled.map((x) => x[0]).filter(Boolean));
          const formats = new Set(filled.map((x) => x[2]).filter(Boolean));
          const specific = filled.filter((x) => countWords(x[1] ?? "") >= 3).length;
          return [
            { ok: filled.length >= 4, score: Math.min(1, filled.length / 4), msg: B("At least 4 posts planned", "Kam az kam 4 posts") },
            { ok: days.size >= Math.min(4, filled.length) && filled.length > 0, score: filled.length ? days.size / Math.max(1, Math.min(4, filled.length)) : 0, msg: B("Spread across different days", "Mukhtalif dinon par") },
            { ok: formats.size >= 2, score: Math.min(1, formats.size / 2), msg: B("Mixes at least 2 formats", "Kam az kam 2 formats") },
            { ok: specific >= Math.max(1, filled.length - 1), score: filled.length ? specific / filled.length : 0, msg: B("Ideas are specific (3+ words each)", "Ideas wazeh (har ek 3+ alfaz)") },
          ];
        } },
      ],
    };
  },
};

export const C4: Activity = {
  id: "cx-c4-sell",
  lab: "cross",
  code: "P4",
  level: "advanced",
  kind: "lesson",
  title: B("Step 4: Sell a service (Freelancing)", "Qadam 4: Service bechein (Freelancing)"),
  summary: B("Turn what you learned into a paid service: pitch social media and design work to another small business.", "Jo seekha usay paid service banayein: kisi aur chhote business ko social media aur design ka kaam pitch karein."),
  minutes: 15,
  objectives: [B("Write a short, specific pitch", "Mukhtasar, wazeh pitch"), B("Price a package after fees", "Fees ke baad package ki qeemat")],
  skills: ["Proposal writing", "Pricing"],
  prereq: [],
  xp: 55,
  passMark: 70,
  make(seed) {
    const b = pickBusiness(bizSeed(seed));
    const r = rand(seed, "c4");
    const target = ["a new café in Gulberg", "a boutique in Saddar", "a gym in F-7", "a dental clinic in DHA", "a school canteen"][Math.floor(r() * 5)];
    const hours = [10, 12, 15][Math.floor(r() * 3)];
    const rate = [8, 10, 12][Math.floor(r() * 3)];
    const fee = 10;
    const gross = Math.round((hours * rate) / (1 - fee / 100));
    return {
      business: target,
      brief: { en: `While building ${b.name} you learned design, numbers and social media. Now pitch a monthly package (8 posts + a simple sales sheet) to ${target}. You estimate ${hours} hours a month and want $${rate}/hour after a ${fee}% platform fee.`, ur: `${b.name} banate hue aap ne design, numbers aur social media seekha. Ab ${target} ko mahana package (8 posts + sales sheet) pitch karein. Andazan ${hours} ghante, aur ${fee}% fee ke baad $${rate}/ghanta chahiye.` },
      blocks: [],
      items: [
        { k: "number", id: "gross", q: B("Monthly package price before the fee (USD, whole dollars)", "Fee se pehle mahana package qeemat (USD)"), answer: gross, tol: 1, unit: "$", explain: { en: `${hours} × ${rate} = $${hours * rate} after fees; ÷ (1 − 0.10) ≈ $${gross}.`, ur: `$${hours * rate} ÷ 0.9 ≈ $${gross}.` }, points: 3 },
        { k: "text", id: "pitch", q: B("Write your pitch message (as on a freelancing platform).", "Pitch paigham likhein (freelancing platform ki tarah)."), minWords: 50, maxWords: 150, rows: 7, points: 7, rules: [
          rule("them", 2, B("Starts with their need", "Unki zaroorat se shuru"), B(`Open with ${target}'s situation, not your life story.`, `${target} ki surat-e-haal se shuru karein, apni kahani se nahi.`), (t) => !/^\s*(hi|hello|dear)?[,!\s]*(i am|my name|i'm)/i.test(t)),
          rule("proof", 2, B("Shows proof from your project", "Apne project se saboot"), B(`Mention what you made for ${b.name} (posts, price sheet, launch plan) with a number.`, `${b.name} ke liye kya banaya (posts, price sheet, launch plan) number ke saath batayein.`), (t) => hasNumber(t) && has(b.name.toLowerCase().split(" ")[0], "my own", "my business", "i built", "i made", "i designed", "i planned")(t)),
          rule("package", 2, B("Clear package and price", "Wazeh package aur qeemat"), B("Say exactly what's included (8 posts, sheet) and the price.", "Batayein kya shamil (8 posts, sheet) aur qeemat."), (t) => has("8 posts", "eight posts", "8 instagram", "posts")(t) && /\$\s?\d|\d+\s?(usd|dollars)/i.test(t)),
          rule("next", 1, B("Easy next step", "Aasaan agla qadam"), B("End with a simple next step (a call, a sample post).", "Aasaan agle qadam par khatam karein (call, sample post)."), has("call", "sample", "chat", "discuss", "let me know", "happy to", "can share")),
        ] },
      ],
    };
  },
};

export const CXCAP: Activity = {
  id: "cx-capstone",
  lab: "cross",
  code: "CAP",
  level: "advanced",
  kind: "capstone",
  title: B("Capstone: one-page business plan", "Capstone: ek safhe ka business plan"),
  summary: B("Bring the four steps together into a one-page plan with numbers that match.", "Chaaron qadam ek safhe ke plan mein jama karein, aise numbers ke saath jo aapas mein milte hon."),
  minutes: 30,
  objectives: [B("Write a plan an investor or parent could follow", "Aisa plan jo investor ya walidain samajh sakein"), B("Keep numbers consistent", "Numbers aapas mein milte hon")],
  skills: ["Business planning", "Branding", "Pricing", "Marketing", "Communication"],
  prereq: ["cx-c1-brand", "cx-c2-numbers", "cx-c3-launch"],
  xp: 120,
  passMark: 70,
  make(seed) {
    const b = pickBusiness(bizSeed(seed));
    const r = rand(seed, "cap");
    const loan = [50000, 75000, 100000][Math.floor(r() * 3)];
    return {
      business: b.name,
      brief: { en: `Your uncle can lend ${pk(loan)} to start ${b.name} (${b.what}, ${b.city}). He wants one page: who it's for, what you sell and at what price, how you'll get customers, when you break even, and the main risk. Use your numbers from Steps 1-3.`, ur: `Aap ke chacha ${b.name} shuru karne ke liye ${pk(loan)} udhaar de sakte hain. Unhein ek safha chahiye: kis ke liye, kya aur kis qeemat par, customers kaise, break-even kab, aur bara khatra. Qadam 1-3 ke numbers use karein.` },
      blocks: [{ k: "text", body: B("Keep each section short. A clear plan with real numbers beats a long one.", "Har hissa mukhtasar rakhein. Asal numbers wala wazeh plan lambe se behtar.") }],
      items: [
        { k: "text", id: "customer", q: B("1. Customer and problem", "1. Customer aur masla"), minWords: 12, maxWords: 70, rows: 3, points: 3, rules: [
          rule("who", 2, B("Names a specific customer", "Khaas customer"), B("Say exactly who buys (age, place, situation).", "Batayein kaun khareedta hai (umar, jagah, halaat)."), has("student", "parent", "mother", "professional", "cook", "cyclist", "worker", "family", "teen", "young", b.city.toLowerCase())),
          rule("why", 1, B("Explains why they'd buy", "Kyun khareedenge"), B("Say what problem you solve for them.", "Batayein kaun sa masla hal karte hain."), has("because", "need", "problem", "busy", "no time", "expensive", "hard to", "want", "struggle")),
        ] },
        { k: "text", id: "offer", q: B("2. Offer, price and margin", "2. Offer, qeemat aur margin"), minWords: 10, maxWords: 80, rows: 3, points: 4, rules: [
          rule("price", 2, B("Gives the price in Rs", "Rs mein qeemat"), B("State your selling price.", "Bechne ki qeemat batayein."), (t) => /rs\.?\s?\d|\d+\s?(rs|rupees|pkr)/i.test(t)),
          rule("margin", 2, B("Mentions cost or margin", "Laagat ya margin"), B("Show the cost per unit or margin %.", "Fi unit laagat ya margin % dikhayein."), has("cost", "margin", "markup", "profit per")),
        ] },
        { k: "text", id: "marketing", q: B("3. Getting customers (channel, budget, first week)", "3. Customers kaise (channel, budget, pehla hafta)"), minWords: 15, maxWords: 90, rows: 4, points: 4, rules: [
          rule("channel", 2, B("Names channels", "Channels ka naam"), B("Say where: Instagram, Facebook groups, WhatsApp, Maps, Daraz...", "Kahan: Instagram, Facebook groups, WhatsApp, Maps, Daraz..."), has("instagram", "facebook", "whatsapp", "tiktok", "maps", "daraz", "group", "flyer", "reel")),
          rule("budget", 1, B("Includes a budget or number", "Budget ya number"), B("Give the ad budget or expected orders.", "Ad budget ya mutawaqqa orders batayein."), hasNumber),
          rule("honest", 1, B("No fake shortcuts", "Jaali shortcut nahi"), B("Don't plan fake reviews or bought followers.", "Jaali reviews ya khareede followers ka plan na karein."), not(has("fake review", "buy followers", "bought followers", "purchase followers"))),
        ] },
        { k: "text", id: "money", q: B(`4. Break-even and paying back ${pk(loan)}`, `4. Break-even aur ${pk(loan)} wapsi`), minWords: 12, maxWords: 80, rows: 3, points: 5, rules: [
          rule("be", 2, B("States break-even units", "Break-even units"), B("Say how many units a month you need to break even.", "Batayein break-even ke liye mahana kitne units."), (t) => has("break-even", "break even", "breakeven")(t) && hasNumber(t)),
          rule("payback", 2, B("Explains payback time", "Wapsi ka waqt"), B("Say how many months to repay, using your monthly profit.", "Mahana munafe se batayein kitne mahine mein wapsi."), (t) => has("month", "mahine", "repay", "pay back", "payback", "return")(t) && hasNumber(t)),
        ] },
        { k: "text", id: "risk", q: B("5. Biggest risk and your plan B", "5. Sab se bara khatra aur plan B"), minWords: 10, maxWords: 60, rows: 3, points: 3, rules: [
          rule("risk", 1, B("Names a real risk", "Asal khatra"), B("Name one risk (fewer sales, costs rising, competitor, season).", "Ek khatra batayein (kam sales, laagat barhna, competitor, season)."), has("risk", "if ", "competitor", "slow", "fewer", "less", "season", "price rise", "inflation", "load shedding")),
          rule("plan", 2, B("Gives a concrete response", "Thos jawab"), B("Say what you'd do about it.", "Batayein us par kya karenge."), has("will", "would", "plan b", "instead", "switch", "reduce", "cut", "add", "try")),
        ] },
      ],
    };
  },
};

export const CROSS_ACTIVITIES: Activity[] = [C1, C2, C3, C4, CXCAP];
export const CROSS_GROUPS = [
  { label: { en: "Build a Business: steps", ur: "Business banayein: qadam" }, ids: ["cx-c1-brand", "cx-c2-numbers", "cx-c3-launch", "cx-c4-sell"] },
  { label: { en: "Capstone", ur: "Capstone" }, ids: ["cx-capstone"] },
];
