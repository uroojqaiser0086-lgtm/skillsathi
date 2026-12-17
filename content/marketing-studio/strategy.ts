// Marketing Lab expansion, part 1: organic strategy (personas, SMART goals, content pillars and
// calendar, captions and hashtags). All businesses are fictional.
import { shuffle } from "@/lib/lab/random";
import type { Activity, Check } from "@/lib/activity/types";
import { B, firstLine, has, hasNumber, hashtags, normalise, not, rule, countWords } from "@/lib/activity/grade";
import { hash32, rng } from "@/lib/lab/random";

export type MBiz = { id: string; name: string; city: string; kind: string; product: string; audience: string; offer: string; handle: string; price: number; tag: string };
export const MBIZ: MBiz[] = [
  { id: "lawn", name: "Lawn & Co", city: "Lahore", kind: "women's clothing brand", product: "printed lawn suits", audience: "women 20–35 shopping for Eid and summer", offer: "Eid collection: 25% off this week", handle: "@lawnandco", price: 4800, tag: "lawnandco" },
  { id: "khoya", name: "Khoya Bakers", city: "Karachi", kind: "home bakery", product: "custom birthday cakes", audience: "parents planning children's birthdays", offer: "Free cupcakes with every 2kg cake", handle: "@khoyabakers", price: 3500, tag: "khoyabakers" },
  { id: "noor", name: "Noor Skin", city: "Karachi", kind: "skincare brand", product: "vitamin C serum", audience: "university students and young professionals with dull skin", offer: "Serum at Rs 2,450 (was Rs 2,900)", handle: "@noorskin.pk", price: 2450, tag: "noorskin" },
  { id: "tikka", name: "Smoky Tikka House", city: "Islamabad", kind: "BBQ restaurant", product: "family BBQ platter", audience: "families and office groups eating out on weekends", offer: "Family Platter Rs 3,999 on weekends", handle: "@smokytikka", price: 3999, tag: "smokytikka" },
  { id: "stepup", name: "StepUp Shoes", city: "Faisalabad", kind: "sneaker store", product: "running shoes", audience: "college students and gym-goers", offer: "Buy 2 pairs, get 15% off", handle: "@stepupshoes", price: 6500, tag: "stepupshoes" },
  { id: "coders", name: "Campus Coders", city: "Lahore", kind: "coding bootcamp", product: "12-week web development course", audience: "students and fresh graduates wanting freelance income", offer: "Early bird: Rs 5,000 off", handle: "@campuscoders", price: 45000, tag: "campuscoders" },
];
export const PK_CITIES = ["lahore", "karachi", "islamabad", "rawalpindi", "faisalabad", "multan", "peshawar", "quetta", "sialkot", "hyderabad", "gujranwala"];
/** A realistic complaint for each business, with the words a good reply should mention. */
export const COMPLAINTS: Record<string, { inbox: string; capstone: string; issue: string[] }> = {
  lawn: { inbox: "parcel arrived 5 days late and the dupatta was torn", capstone: "Ordered size M, got L, and it came a week late. Very disappointed.", issue: ["size", "wrong", "torn", "damage", "late", "delay"] },
  khoya: { inbox: "birthday cake arrived 2 hours late and the icing was smashed", capstone: "Ordered a chocolate cake for my son's birthday, got vanilla, and it came 2 hours late. Very disappointed.", issue: ["late", "delay", "wrong", "flavour", "flavor", "vanilla", "chocolate", "smash", "damage"] },
  noor: { inbox: "serum arrived 5 days late and the bottle was leaking", capstone: "My serum bottle arrived leaking and it came a week late. Very disappointed.", issue: ["leak", "damage", "broken", "late", "delay"] },
  tikka: { inbox: "order arrived 2 hours late and cold", capstone: "Our BBQ platter came an hour late and cold, and the naan was missing. Very disappointed.", issue: ["late", "cold", "delay", "missing", "naan"] },
  stepup: { inbox: "shoes arrived 5 days late in the wrong size", capstone: "Ordered size 9, got size 8, and it came a week late. Very disappointed.", issue: ["size", "wrong", "late", "delay"] },
  coders: { inbox: "class link never came after I paid, so I missed the first class", capstone: "I paid for the course but never got the class link, and nobody replied for 3 days. Very disappointed.", issue: ["link", "access", "class", "reply", "late", "delay", "missed"] },
};

/** "a family BBQ platter", "printed lawn suits": the product with an article when it is singular. */
export const aProduct = (b: MBiz) => (/s$/.test(b.product) ? b.product : `${/^[aeiou]/i.test(b.product) ? "an" : "a"} ${b.product}`);

export const rand = (seed: number, salt: string) => rng(hash32(`${salt}:${seed}`));
export const pickBiz = (seed: number, ids?: string[]) => {
  const list = ids ? MBIZ.filter((b) => ids.includes(b.id)) : MBIZ;
  return list[Math.floor(rand(seed, "mbiz")() * list.length)];
};
export const CTA = ["order", "dm", "visit", "book", "shop", "buy", "call", "whatsapp", "link in bio", "register", "enrol", "enroll", "comment", "tap", "message us", "sign up"];

export const M1: Activity = {
  id: "mk-m1-persona",
  lab: "marketing",
  code: "M1",
  level: "beginner",
  kind: "lesson",
  title: B("Know your audience: build a persona", "Apne audience ko jaanein: persona banayein"),
  summary: B("Turn a vague audience into a real person you can write for.", "Mubham audience ko aik asal insaan mein badlein jis ke liye aap likh saken."),
  minutes: 12,
  objectives: [B("Describe a target customer precisely", "Target customer ko bariki se bayan karein"), B("Choose platforms based on the persona", "Persona ki buniyad par platform chunein")],
  skills: ["persona", "audience research"],
  prereq: [],
  xp: 30,
  passMark: 70,
  mentorStep: "persona",
  make(seed) {
    const b = pickBiz(seed);
    const youngVideo = ["noor", "stepup", "coders"].includes(b.id);
    return {
      business: b.name,
      brief: { en: `${b.name} is a ${b.kind} in ${b.city} selling ${aProduct(b)}. The owner says "our customers are everyone". Build one clear persona from their real audience: ${b.audience}.`, ur: `${b.name} ${b.city} mein ${b.kind} hai jo ${b.product} bechta hai. Owner kehta hai "hamare customers sab hain". Unke asal audience (${b.audience}) se aik wazeh persona banayein.` },
      blocks: [{ k: "metrics", items: [{ label: B("Business", "Business"), value: b.name }, { label: B("Product", "Product"), value: b.product }, { label: B("Price", "Qeemat"), value: `Rs ${b.price.toLocaleString("en-US")}` }, { label: B("Audience notes", "Audience notes"), value: b.audience }] }],
      items: [
        {
          k: "text",
          id: "who",
          q: B("Who is she or he? Name, age, city, job or study, and a typical day.", "Woh kaun hai? Naam, umar, shehar, kaam ya taleem, aur aam din."),
          minWords: 25,
          maxWords: 120,
          points: 3,
          tag: "strategy",
          rules: [
            rule("age", 1, B("Gives an age or age range", "Umar ya umar ki range di"), B("Add an age (e.g. 24) or a range (22–28).", "Umar likhein (jaise 24) ya range (22–28)."), (t) => /\b(1[6-9]|[2-6]\d)\b/.test(t)),
            rule("city", 1, B("Names a Pakistani city", "Pakistani shehar ka naam"), B("Say where they live, e.g. Lahore.", "Batayein kahan rehte hain, jaise Lahore."), has(...PK_CITIES)),
            rule("job", 1, B("Says what they do", "Batata hai woh kya karte hain"), B("Add their job or studies.", "Unka kaam ya taleem likhein."), has("student", "work", "job", "teacher", "doctor", "engineer", "manager", "mother", "father", "housewife", "freelanc", "office", "business", "university", "college", "graduate", "bank")),
            rule("named", 1, B("Gives the persona a name", "Persona ka naam rakha"), B("Give them a name, like 'Ayesha'. It makes writing for them easier.", "Naam rakhein, jaise 'Ayesha'. Is se likhna aasaan hota hai."), (t) => /\b[A-Z][a-z]{2,}\b/.test(t.replace(/^\s*[A-Z][a-z]+\s/, "")) || /name/i.test(t)),
          ],
        },
        {
          k: "text",
          id: "pains",
          q: B(`What problems or wishes make them want ${aProduct(b)}? List at least two, in their words.`, `Kaun se masle ya khwahishein unhein ${b.product} ki taraf le jati hain? Kam az kam do, unke alfaz mein.`),
          minWords: 15,
          maxWords: 100,
          points: 3,
          tag: "strategy",
          rules: [
            rule("two", 1, B("Lists at least two needs", "Kam az kam do zaroorat"), B("Give two separate problems or wishes (new lines or 'and').", "Do alag masle ya khwahishein (nayi lines ya 'aur')."), (t) => t.split(/\n|,|;|\band\b|\baur\b/).filter((x) => x.trim().split(/\s+/).length >= 2).length >= 2),
            rule("specific", 1, B("Specific to this product", "Is product se mutaliq"), B(`Connect each need to ${aProduct(b)}.`, `Har zaroorat ko ${b.product} se joren.`), has(...b.product.toLowerCase().split(" ").filter((w) => w.length > 3))),
            rule("money", 1, B("Thinks about price or value", "Qeemat ya value ka khayal"), B("Mention budget, price or value: Pakistani shoppers compare.", "Budget, qeemat ya value ka zikr: Pakistani khareedar muqabla karte hain."), has("price", "budget", "afford", "expensive", "cheap", "value", "worth", "rs", "discount", "paisa", "sasta", "mehnga")),
          ],
        },
        { k: "choice", id: "platform", q: B("Where should this business post first for this persona?", "Is persona ke liye business pehle kahan post kare?"), options: [{ id: "ig", label: B("Instagram and TikTok (short video, visual)", "Instagram aur TikTok (chhoti video, tasveerein)") }, { id: "fb", label: B("Facebook groups and WhatsApp (community, sharing)", "Facebook groups aur WhatsApp (community, share)") }, { id: "li", label: B("LinkedIn (professional)", "LinkedIn (professional)") }, { id: "tv", label: B("TV ads", "TV ads") }], correct: [youngVideo ? "ig" : b.id === "khoya" || b.id === "tikka" ? "fb" : "ig"], explain: youngVideo ? B("Young audiences discover products through short visual video on Instagram and TikTok.", "Jawan audience Instagram aur TikTok ki chhoti videos se products dhoondti hai.") : B("Families and local food buyers share recommendations in Facebook groups and WhatsApp; Instagram also helps for food and fashion visuals.", "Families aur local khane ke khareedar Facebook groups aur WhatsApp par mashware share karte hain; khane aur fashion ke liye Instagram bhi madadgar."), points: 2, tag: "strategy" },
      ],
    };
  },
};

export const M2: Activity = {
  id: "mk-m2-smart",
  lab: "marketing",
  code: "M2",
  level: "beginner",
  kind: "lesson",
  title: B("SMART goals", "SMART goals"),
  summary: B("Spot vague goals and rewrite them so success can be measured.", "Mubham goals pehchanein aur aise likhein ke kamyabi naapi ja sake."),
  minutes: 10,
  objectives: [B("Recognise Specific, Measurable, Achievable, Relevant, Time-bound goals", "Specific, Measurable, Achievable, Relevant, Time-bound goals pehchanein")],
  skills: ["SMART goals", "metrics"],
  prereq: [],
  xp: 30,
  passMark: 70,
  mentorStep: "goals",
  make(seed) {
    const b = pickBiz(seed);
    const r = rand(seed, "m2");
    const goals = shuffle([
      { id: "a", t: "Become famous on Instagram", smart: false },
      { id: "b", t: `Get 40 WhatsApp orders for ${aProduct(b)} from Instagram in the next 30 days`, smart: true },
      { id: "c", t: "Post more content and increase engagement", smart: false },
      { id: "d", t: "Reach 1 million followers by next month with no budget", smart: false },
    ], r);
    return {
      business: b.name,
      brief: { en: `${b.name}'s owner wrote this year's marketing goals. Help them decide which ones are SMART, then rewrite a vague one.`, ur: `${b.name} ke owner ne is saal ke marketing goals likhe. Faisla karein kaun se SMART hain, phir aik mubham goal dobara likhein.` },
      blocks: [{ k: "text", body: B("SMART = Specific (what exactly), Measurable (a number), Achievable (realistic for the budget), Relevant (helps the business), Time-bound (a deadline).", "SMART = Specific (bilkul kya), Measurable (aik number), Achievable (budget ke hisaab se mumkin), Relevant (business ki madad), Time-bound (deadline).") }],
      items: [
        { k: "choice", id: "which", q: B("Which goal is SMART?", "Kaun sa goal SMART hai?"), options: goals.map((g) => ({ id: g.id, label: { en: g.t, ur: g.t } })), correct: ["b"], explain: B("It names the result (WhatsApp orders), a number (40), the channel and a deadline (30 days). 'Reach 1 million with no budget' has numbers but isn't achievable.", "Is mein nateeja (WhatsApp orders), number (40), channel aur deadline (30 din) hai. 'Bina budget 10 lakh' mein number hai magar mumkin nahi."), points: 2, tag: "strategy" },
        {
          k: "text",
          id: "rewrite",
          q: B(`Rewrite "Post more content and increase engagement" as a SMART goal for ${b.name}.`, `"Post more content and increase engagement" ko ${b.name} ke liye SMART goal banayein.`),
          minWords: 10,
          maxWords: 50,
          points: 4,
          tag: "strategy",
          rules: [
            rule("number", 1, B("Has a target number", "Target number hai"), B("Add a number (e.g. 4% engagement rate, 50 saves, 30 orders).", "Number likhein (jaise 4% engagement, 50 saves, 30 orders)."), hasNumber),
            rule("time", 1, B("Has a deadline", "Deadline hai"), B("Add a time frame (by 31 January, in 6 weeks).", "Waqt likhein (31 January tak, 6 hafton mein)."), has("day", "week", "month", "by ", "until", "end of", "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december", "quarter", "q1", "q2")),
            rule("metric", 1, B("Names what is measured", "Kya naapa jayega batata hai"), B("Name the metric: engagement rate, saves, comments, followers, orders, clicks.", "Metric batayein: engagement rate, saves, comments, followers, orders, clicks."), has("engagement", "save", "comment", "share", "follower", "order", "click", "reach", "like", "message", "lead", "sale")),
            rule("channel", 1, B("Says which platform or content", "Platform ya content batata hai"), B("Say where: Instagram, Facebook, TikTok, Reels…", "Kahan: Instagram, Facebook, TikTok, Reels…"), has("instagram", "facebook", "tiktok", "reel", "post", "story", "youtube", "whatsapp", "linkedin")),
          ],
        },
      ],
    };
  },
};

export function calendarChecks(rows: string[][]): Check[] {
  const filled = rows.filter((r) => r.some((c) => c.trim()));
  const pillars = new Set(filled.map((r) => normalise(r[1] ?? "")).filter(Boolean));
  const formats = new Set(filled.map((r) => normalise(r[2] ?? "")).filter(Boolean));
  const promo = filled.filter((r) => /offer|sale|discount|promo|deal|buy|price/i.test(r[1] ?? "")).length;
  const ctas = filled.filter((r) => (r[4] ?? "").trim().length >= 2).length;
  // the same idea pasted on every day is one idea
  const ideas = new Set(filled.map((r) => normalise(r[3] ?? "")).filter((x) => countWords(x) >= 4)).size;
  const out: Check[] = [];
  out.push(filled.length >= 7 ? { ok: true, score: 1, msg: B("A full week planned.", "Poora hafta plan.") } : { ok: false, score: filled.length / 7, msg: B(`Plan all 7 days (you have ${filled.length}).`, `7 din plan karein (abhi ${filled.length}).`) });
  out.push(pillars.size >= 3 ? { ok: true, score: 1, msg: B(`${pillars.size} different content pillars.`, `${pillars.size} mukhtalif pillars.`) } : { ok: false, score: pillars.size / 3, msg: B("Use at least 3 different pillars (e.g. tips, behind the scenes, customer stories, offers).", "Kam az kam 3 pillars (jaise tips, behind the scenes, customer stories, offers).") });
  out.push(formats.size >= 3 ? { ok: true, score: 1, msg: B("A mix of formats.", "Formats ka mix.") } : { ok: false, score: formats.size / 3, msg: B("Mix at least 3 formats: Reel, carousel, story, static post, live…", "Kam az kam 3 formats: Reel, carousel, story, post, live…") });
  out.push(promo <= Math.ceil(filled.length * 0.3) ? { ok: true, score: 1, msg: B("Not too salesy (about 1 in 3 or fewer posts sell).", "Zyada bechne wala nahi (taqreeban 3 mein se 1).") } : { ok: false, score: 0.4, msg: B("Too many selling posts. Keep offers to about a third; the rest should help, teach or entertain.", "Bechne wali posts zyada. Offers taqreeban 1/3 rakhein; baqi madad, seekh ya tafreeh.") });
  out.push(ideas >= filled.length && filled.length ? { ok: true, score: 1, msg: B("Every post has a real idea.", "Har post mein asal idea.") } : { ok: false, score: filled.length ? ideas / filled.length : 0, msg: B("Write a different, specific idea for each post (4+ words), not just 'post'.", "Har post ka specific idea (4+ alfaz), sirf 'post' nahi.") });
  out.push(ctas >= filled.length && filled.length ? { ok: true, score: 1, msg: B("Every post asks for an action.", "Har post action maangti hai.") } : { ok: false, score: filled.length ? ctas / filled.length : 0, msg: B("Give every post a call to action (save, comment, DM, order…).", "Har post ka call to action (save, comment, DM, order…).") });
  return out;
}

export const M3: Activity = {
  id: "mk-m3-calendar",
  lab: "marketing",
  code: "M3",
  level: "intermediate",
  kind: "lesson",
  title: B("Content pillars and a weekly calendar", "Content pillars aur hafte ka calendar"),
  summary: B("Plan a balanced week of posts: pillars, formats, ideas and calls to action.", "Posts ka mutawazin hafta: pillars, formats, ideas aur call to action."),
  minutes: 20,
  objectives: [B("Plan content around pillars", "Pillars ke gird content plan karein"), B("Balance selling with value", "Bechne aur faida dene mein tawazun")],
  skills: ["content calendar", "content pillars", "formats"],
  prereq: ["mk-m1-persona"],
  xp: 45,
  passMark: 70,
  mentorStep: "calendar",
  make(seed) {
    const b = pickBiz(seed);
    return {
      business: b.name,
      brief: { en: `Plan next week's Instagram for ${b.name} (${b.offer}). Their audience: ${b.audience}. Use pillars such as tips, behind the scenes, customer stories, product and offers. Don't make every post a sale.`, ur: `${b.name} ke aglay hafte ka Instagram plan karein (${b.offer}). Audience: ${b.audience}. Pillars jaise tips, behind the scenes, customer stories, product aur offers. Har post sale na ho.` },
      blocks: [],
      items: [{ k: "grid", id: "week", q: B("Fill one row per day.", "Har din ki aik row bharein."), rows: 7, points: 8, tag: "strategy", cols: [{ id: "day", label: B("Day", "Din"), options: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] }, { id: "pillar", label: B("Pillar", "Pillar") }, { id: "format", label: B("Format", "Format"), options: ["Reel", "Carousel", "Static post", "Story", "Live", "Poll story"] }, { id: "idea", label: B("Post idea", "Post idea") }, { id: "cta", label: B("Call to action", "Call to action") }], check: calendarChecks }],
    };
  },
};

export function captionRules(b: MBiz, platform: "instagram" | "facebook" | "tiktok") {
  // Same ranges as the lesson "Hooks, captions, CTAs and hashtags": Instagram 3-6, Facebook 1-3.
  const [minTags, maxTags] = platform === "instagram" ? [3, 6] : platform === "tiktok" ? [3, 6] : [1, 3];
  return [
    rule("hook", 2, B("Opens with a hook", "Hook se shuru"), B("Start with a hook in the first line: a question, a number or a bold promise, under 12 words.", "Pehli line hook ho: sawal, number ya dalair wada, 12 alfaz se kam."), (t) => { const f = firstLine(t); return countWords(f) <= 12 && /[?!]|\d|you|aap|stop|secret|new|finally/i.test(f); }),
    rule("offer", 2, B("Mentions the offer", "Offer ka zikr"), B(`Include the offer: ${b.offer}.`, `Offer shamil karein: ${b.offer}.`), (t) => b.offer.toLowerCase().split(/[:,]/)[0].split(" ").filter((w) => w.length > 3).some((w) => t.toLowerCase().includes(w))),
    rule("cta", 2, B("Clear call to action", "Wazeh call to action"), B("Tell people exactly what to do: DM, order on WhatsApp, link in bio…", "Bilkul batayein kya karna hai: DM, WhatsApp par order, link in bio…"), has(...CTA)),
    rule("tags", 1, B(`Sensible hashtags (${minTags}–${maxTags})`, `Munasib hashtags (${minTags}–${maxTags})`), B(`Use between ${minTags} and ${maxTags} specific hashtags for ${platform}.`, `${platform} ke liye ${minTags} se ${maxTags} khaas hashtags.`), (t) => { const n = hashtags(t).length; return n >= minTags && n <= maxTags; }),
    rule("product", 1, B("Talks about this brand's product", "Is brand ke product ki baat"), B(`Mention ${b.name} or the ${b.product} so the caption fits the brand.`, `${b.name} ya ${b.product} ka zikr karein taake caption brand ke mutabiq ho.`), (t) => { const x = t.toLowerCase(); return [...b.product.split(/\s+/), ...b.name.split(/\s+/), b.tag].filter((w) => w.length > 3).some((w) => x.includes(w.toLowerCase())); }),
    rule("brand", 1, B("Includes a branded or local hashtag", "Brand ya shehar ka hashtag"), B(`Add #${b.tag} or a city tag like #${b.city}.`, `#${b.tag} ya shehar ka tag jaise #${b.city} lagayein.`), (t) => hashtags(t).some((h) => h.includes(b.tag) || h.includes(b.city.toLowerCase()))),
    rule("spam", 1, B("No spammy hashtags", "Spam hashtags nahi"), B("Remove #follow4follow, #like4like and similar: they attract bots, not customers.", "#follow4follow, #like4like waghaira hatayein: yeh bots laate hain, customers nahi."), not(has("#follow4follow", "#like4like", "#f4f", "#l4l", "#followforfollow", "#likeforlike"))),
    rule("caps", 1, B("No shouting", "Cheekhna nahi"), B("Avoid writing whole sentences in CAPITALS.", "Poore jumlay CAPITALS mein na likhein."), (t) => !/([A-Z]{4,}\s+){3,}/.test(t)),
  ];
}

export const M4: Activity = {
  id: "mk-m4-captions",
  lab: "marketing",
  code: "M4",
  level: "intermediate",
  kind: "lesson",
  title: B("Captions and hashtags that work", "Captions aur hashtags jo kaam karein"),
  summary: B("Write an Instagram caption and a Facebook version for the same offer.", "Aik hi offer ke liye Instagram caption aur Facebook version likhein."),
  minutes: 15,
  objectives: [B("Write hooks and calls to action", "Hooks aur call to action likhein"), B("Adapt a caption to each platform", "Caption ko har platform ke mutabiq dhaalein")],
  skills: ["copywriting", "hashtags", "platform differences"],
  prereq: ["mk-m1-persona"],
  xp: 40,
  passMark: 70,
  mentorStep: "caption",
  make(seed) {
    const b = pickBiz(seed);
    return {
      business: b.name,
      brief: { en: `${b.name} is posting "${b.offer}". Write the Instagram caption, then a Facebook version (Facebook audiences read a bit more and use fewer hashtags).`, ur: `${b.name} "${b.offer}" post kar raha hai. Instagram caption likhein, phir Facebook version (Facebook par log thora zyada parhte hain aur kam hashtags).` },
      blocks: [{ k: "metrics", items: [{ label: B("Audience", "Audience"), value: b.audience }, { label: B("Handle", "Handle"), value: b.handle }] }],
      items: [
        { k: "text", id: "ig", q: B("Instagram caption", "Instagram caption"), minWords: 15, maxWords: 90, rows: 6, points: 5, rules: captionRules(b, "instagram"), tag: "copy" },
        { k: "text", id: "fb", q: B("Facebook caption", "Facebook caption"), minWords: 20, maxWords: 130, rows: 6, points: 4, rules: captionRules(b, "facebook"), tag: "copy" },
        { k: "choice", id: "time", q: B("When is a sensible time to post for this audience in Pakistan?", "Pakistan mein is audience ke liye post ka munasib waqt?"), options: [{ id: "a", label: B("3 am", "Raat 3 baje") }, { id: "b", label: B("Evenings around 8–10 pm, then check your own Insights", "Shaam 8–10 baje ke qareeb, phir apne Insights dekhein") }, { id: "c", label: B("Always exactly 12 noon", "Hamesha theek 12 baje") }], correct: ["b"], explain: B("Many Pakistani users scroll most in the evening, but the right answer is always in your own Insights: test and compare.", "Bohat se Pakistani users shaam ko zyada scroll karte hain, magar asal jawab aap ke apne Insights mein hai: test karke compare karein."), points: 1, tag: "strategy" },
      ],
    };
  },
};

export const STRATEGY = [M1, M2, M3, M4];
