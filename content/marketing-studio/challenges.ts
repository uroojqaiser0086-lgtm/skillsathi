// Marketing challenges A to E and the campaign-report capstone, built from the same pieces as
// the lessons but with less guidance and combined skills.
import type { Activity, Block, Item } from "@/lib/activity/types";
import { B, has, hasNumber, rule } from "@/lib/activity/grade";
import { COMPLAINTS, CTA, aProduct, M1, M2, M4, calendarChecks, captionRules, pickBiz, rand } from "./strategy";
import { M6, replyRules } from "./community";
import { M7, M8, M9, budgetChecks } from "./ads";

const itemsOf = (a: Activity, seed: number, ids: string[], prefix = "") => a.make(seed).items.filter((i) => ids.includes(i.id)).map((i) => ({ ...i, id: prefix + i.id })) as Item[];

export const MA: Activity = {
  id: "mk-ch-a-launch", lab: "marketing", code: "Challenge A", level: "intermediate", kind: "challenge",
  title: B("Launch Plan", "Launch plan"), summary: B("Persona, SMART goal and a first week of content for a launch, in one go.", "Launch ke liye persona, SMART goal aur pehla hafta, aik saath."),
  minutes: 30, objectives: [B("Connect audience, goal and content", "Audience, goal aur content ko jorna")], skills: ["strategy", "planning"], prereq: ["mk-m3-calendar"], xp: 70, passMark: 70, mentorStep: "calendar",
  make(seed) {
    const b = pickBiz(seed);
    return {
      business: b.name,
      brief: { en: `${b.name} is launching ${aProduct(b)} on Instagram next Monday. Build the launch plan: who it's for, one SMART goal, and the first week of posts.`, ur: `${b.name} aglay peer Instagram par ${b.product} launch kar raha hai. Launch plan: kis ke liye, aik SMART goal, aur pehle hafte ki posts.` },
      blocks: [{ k: "metrics", items: [{ label: B("Offer", "Offer"), value: b.offer }, { label: B("Audience notes", "Audience notes"), value: b.audience }] }],
      items: [
        ...itemsOf(M1, seed, ["who"]),
        { ...itemsOf(M2, seed, ["rewrite"])[0], q: B("Your SMART goal for the launch month", "Launch ke mahine ka SMART goal") },
        { k: "grid", id: "week", q: B("Launch week", "Launch ka hafta"), rows: 7, points: 8, tag: "strategy", cols: [{ id: "day", label: B("Day", "Din"), options: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] }, { id: "pillar", label: B("Pillar", "Pillar") }, { id: "format", label: B("Format", "Format"), options: ["Reel", "Carousel", "Static post", "Story", "Live", "Poll story"] }, { id: "idea", label: B("Post idea", "Post idea") }, { id: "cta", label: B("Call to action", "Call to action") }], check: calendarChecks },
      ],
    };
  },
};

export const MB: Activity = {
  id: "mk-ch-b-crisis", lab: "marketing", code: "Challenge B", level: "advanced", kind: "challenge",
  title: B("Crisis Night: the follow-up", "Crisis ki raat: follow-up"), summary: B("Handle the first night, then write the update once the facts are in.", "Pehli raat sambhalein, phir haqaiq aane par update likhein."),
  minutes: 25, objectives: [B("Keep promises during a crisis", "Crisis mein wade nibhayein")], skills: ["crisis communication"], prereq: ["mk-m6-crisis"], xp: 80, passMark: 70, mentorStep: "crisis",
  make(seed) {
    const base = M6.make(seed);
    const found = rand(seed, "mb")() < 0.5;
    return {
      ...base,
      brief: { en: `${base.brief.en} Next afternoon: the investigation found ${found ? "a supplier batch problem, now removed" : "no fault in your product; the customer had an unrelated allergy"}.`, ur: `${base.brief.ur} Agli dopahar: tehqeeq mein ${found ? "supplier batch ka masla mila, ab hata diya" : "aap ke product mein koi kharabi nahi mili; customer ko alag allergy thi"}.` },
      items: [
        ...base.items,
        { k: "text", id: "update", q: B("Write the follow-up update post.", "Follow-up update post likhein."), minWords: 35, maxWords: 120, rows: 6, points: 6, tag: "community", rules: [
          rule("thanks", 1, B("Thanks people for patience", "Sabr ka shukriya"), B("Thank people for waiting.", "Intezar ka shukriya."), has("thank", "shukriya", "patience")),
          rule("facts", 2, B("States what you found", "Kya mila batata hai"), B("Say clearly what the investigation found.", "Saaf batayein tehqeeq mein kya mila."), has("found", "investigation", "result", "checked", "batch", "supplier", "allerg")),
          found ? rule("fix", 2, B("Says what you changed", "Kya badla"), B("Say what you changed so it can't happen again.", "Batayein kya badla taake dobara na ho."), has("changed", "removed", "replaced", "new supplier", "stopped", "improved")) : rule("kind", 2, B("Stays kind, no blame", "Narmi, ilzam nahi"), B("Even if it wasn't your fault, don't blame the customer. Wish them well.", "Chahe ghalti aap ki na ho, customer par ilzam na dein. Duaa dein."), (t) => !/(liar|fake|lied|jhoot|her fault|his fault)/i.test(t) && has("wish", "hope", "better", "well", "recover", "care")(t)),
          rule("contact", 1, B("Keeps a contact route open", "Rabta khula"), B("Say how worried customers can reach you.", "Fikarmand customers rabta kaise karein."), has("dm", "whatsapp", "call", "contact", "message")),
        ] },
      ],
    };
  },
};

export const MC: Activity = {
  id: "mk-ch-c-funnel", lab: "marketing", code: "Challenge C", level: "advanced", kind: "challenge",
  title: B("Fix the Funnel", "Funnel theek karein"), summary: B("Diagnose a campaign with real numbers and say exactly what to change.", "Asal numbers se campaign diagnose karein aur bilkul batayein kya badlein."),
  minutes: 20, objectives: [B("Diagnose and prescribe", "Diagnose aur hal")], skills: ["funnels", "analysis"], prereq: ["mk-m8-funnel"], xp: 80, passMark: 70, mentorStep: "results",
  make(seed) {
    const a = M8.make(seed + 101);
    const b = pickBiz(seed + 101);
    return { ...a, items: [...a.items, { k: "text", id: "plan", q: B("In 3–5 sentences, tell the owner what to change first and how you'll know it worked.", "3–5 jumlon mein owner ko batayein pehle kya badlein aur kaise pata chalega ke kaam bana."), minWords: 35, maxWords: 120, rows: 5, points: 5, tag: "ads", rules: [
      rule("num", 1, B("Uses numbers from the funnel", "Funnel ke numbers"), B("Quote at least one number from the funnel.", "Funnel ka kam az kam aik number."), hasNumber),
      rule("change", 2, B("Names a concrete change", "Thos tabdeeli"), B("Say exactly what to change (page speed, photos, COD, hook…).", "Bilkul kya badlein (page speed, photos, COD, hook…)."), has("page", "photo", "price", "review", "cod", "cash on delivery", "delivery", "hook", "creative", "speed", "whatsapp", "checkout")),
      rule("measure", 2, B("Says how success is measured", "Kamyabi kaise naapein"), B("Name the metric and target you'll watch.", "Metric aur target batayein."), has("rate", "%", "ctr", "conversion", "cost per", "cpa", "roas", "orders")),
      rule("time", 1, B("Gives a time frame", "Waqt"), B("Say how long you'll test it.", "Kitni der test karenge."), has("day", "week", "month")),
    ] }], business: b.name };
  },
};

export const MD: Activity = {
  id: "mk-ch-d-sprint", lab: "marketing", code: "Challenge D", level: "intermediate", kind: "challenge",
  title: B("Caption Sprint", "Caption sprint"), summary: B("Three platforms, one offer, fifteen minutes.", "Teen platforms, aik offer, pandrah minute."),
  minutes: 15, objectives: [B("Write fast for different platforms", "Mukhtalif platforms ke liye tez likhein")], skills: ["copywriting"], prereq: ["mk-m4-captions"], xp: 60, passMark: 70, mentorStep: "caption",
  make(seed) {
    const b = pickBiz(seed + 7);
    return {
      business: b.name,
      brief: { en: `${b.name}: "${b.offer}". Write an Instagram caption, a Facebook post and a TikTok caption (TikTok: very short, 3–6 hashtags).`, ur: `${b.name}: "${b.offer}". Instagram caption, Facebook post aur TikTok caption likhein (TikTok: bohat mukhtasar, 3–6 hashtags).` },
      blocks: [{ k: "metrics", items: [{ label: B("Audience", "Audience"), value: b.audience }] }],
      items: [
        { k: "text", id: "ig", q: B("Instagram", "Instagram"), minWords: 15, maxWords: 90, rows: 5, points: 4, rules: captionRules(b, "instagram"), tag: "copy" },
        { k: "text", id: "fb", q: B("Facebook", "Facebook"), minWords: 20, maxWords: 130, rows: 5, points: 4, rules: captionRules(b, "facebook"), tag: "copy" },
        { k: "text", id: "tt", q: B("TikTok", "TikTok"), minWords: 5, maxWords: 35, rows: 3, points: 4, rules: captionRules(b, "tiktok"), tag: "copy" },
      ],
    };
  },
};

export const ME: Activity = {
  id: "mk-ch-e-budget", lab: "marketing", code: "Challenge E", level: "advanced", kind: "challenge",
  title: B("Budget Split", "Budget ki taqseem"), summary: B("Split a monthly ad budget across the funnel and work out the sales needed to break even.", "Mahana ad budget funnel par baantein aur break even ke liye sales nikalein."),
  minutes: 20, objectives: [B("Plan spend across awareness, consideration and retargeting", "Awareness, consideration aur retargeting par kharch")], skills: ["budgeting", "ROAS"], prereq: ["mk-m9-fatigue"], xp: 80, passMark: 70, mentorStep: "results",
  make(seed) {
    const b = pickBiz(seed + 3);
    const total = [60000, 80000, 100000, 120000][Math.floor(rand(seed, "me")() * 4)];
    const target = 3;
    return {
      business: b.name,
      brief: { en: `${b.name} has Rs ${total.toLocaleString("en-US")} for next month's Meta ads. Split it across the funnel, with a short reason for each.`, ur: `${b.name} ke paas aglay mahine ke Meta ads ke liye Rs ${total.toLocaleString("en-US")} hain. Funnel par baantein, har ek ki mukhtasar wajah ke saath.` },
      blocks: [{ k: "metrics", items: [{ label: B("Budget", "Budget"), value: `Rs ${total.toLocaleString("en-US")}` }, { label: B("Average order", "Average order"), value: `Rs ${b.price.toLocaleString("en-US")}` }, { label: B("Target ROAS", "Target ROAS"), value: `${target}×` }] }],
      items: [
        { k: "grid", id: "split", q: B("Your split (Rs)", "Aap ki taqseem (Rs)"), rows: 3, points: 6, tag: "ads", cols: [{ id: "stage", label: B("Stage", "Marhala"), options: ["Awareness", "Consideration", "Retargeting"] }, { id: "amount", label: B("Amount (Rs)", "Raqam (Rs)") }, { id: "why", label: B("Why", "Kyun") }], check: budgetChecks(total) },
        { k: "number", id: "rev", q: B(`Revenue needed for a ${target}× ROAS (Rs)`, `${target}× ROAS ke liye zaroori revenue (Rs)`), answer: total * target, tol: 1, explain: { en: `Revenue = ROAS × spend = ${target} × ${total.toLocaleString("en-US")} = Rs ${(total * target).toLocaleString("en-US")}.`, ur: `Rs ${(total * target).toLocaleString("en-US")}.` }, points: 2, tag: "ads" },
        { k: "number", id: "orders", q: B("How many orders is that (round up)?", "Yeh kitne orders (upar round karein)?"), answer: Math.ceil((total * target) / b.price), tol: 0, explain: { en: `${(total * target).toLocaleString("en-US")} ÷ ${b.price.toLocaleString("en-US")} = ${Math.ceil((total * target) / b.price)} orders.`, ur: `${Math.ceil((total * target) / b.price)} orders.` }, points: 2, tag: "ads" },
      ],
    };
  },
};

export const MCAP: Activity = {
  id: "mk-capstone", lab: "marketing", code: "Capstone", level: "advanced", kind: "capstone",
  title: B("Capstone: campaign report", "Capstone: campaign report"), summary: B("Plan, write, analyse and recommend: a full campaign report for a client.", "Plan, likhna, tajziya aur mashwara: client ke liye poori campaign report."),
  minutes: 75, objectives: [B("Bring strategy, copy, community and ads together", "Strategy, copy, community aur ads ikattha"), B("Report clearly to a client", "Client ko wazeh report")], skills: ["strategy", "copywriting", "community", "ads analysis", "reporting"], prereq: ["mk-ch-a-launch"], xp: 150, passMark: 70, mentorStep: "results",
  make(seed) {
    const b = pickBiz(seed + 11);
    const ab = M7.make(seed + 11);
    const fat = M9.make(seed + 11);
    const complaint = COMPLAINTS[b.id];
    const inbox = replyRules("Sana", complaint.issue, true);
    // The A/B test and the main campaign are different budgets and periods: label them so the totals don't look contradictory.
    const part = (en: string, ur: string): Block => ({ k: "text", body: B(en, ur) });
    const relabel = (bl: Block, en: string, ur: string): Block => ("title" in bl && bl.title ? { ...bl, title: B(`${en}: ${bl.title.en}`, `${ur}: ${bl.title.ur}`) } as Block : bl);
    return {
      business: b.name,
      title: B("Campaign report", "Campaign report"),
      brief: { en: `You ran ${b.name}'s Instagram for a month (${b.offer}). Write the client report: who you targeted, the goal, the content plan, a sample caption, how you handled a complaint, what the ad data says, and what to do next month.`, ur: `Aap ne aik mahina ${b.name} ka Instagram chalaya (${b.offer}). Client report likhein: kis ko target kiya, goal, content plan, sample caption, shikayat kaise sambhali, ad data kya kehta hai, aur aglay mahine kya karein.` },
      blocks: [
        part("Part 1: the A/B test. Two ads tested for one week with a small test budget, separate from the main campaign below.", "Hissa 1: A/B test. Do ads aik hafta chhote test budget se test hue, neeche wali main campaign se alag."),
        ...ab.blocks.map((bl) => relabel(bl, "A/B test (1 week)", "A/B test (1 hafta)")),
        part("Part 2: the main campaign. The winning style ran for five weeks with the full monthly budget. Use these totals for ROAS.", "Hissa 2: main campaign. Jeetne wala style poore mahine ke budget se paanch hafte chala. ROAS ke liye yeh totals use karein."),
        ...fat.blocks.map((bl) => relabel(bl, "Main campaign (5 weeks)", "Main campaign (5 hafte)")),
        { k: "messages", title: B("A complaint from this month", "Is mahine ki shikayat"), items: [{ from: "Sana", text: complaint.capstone, kind: "comment" }] },
      ],
      items: [
        { ...M1.make(seed + 11).items[0], id: "persona", tag: "strategy" },
        { ...M2.make(seed + 11).items[1], id: "goal", q: B("The SMART goal you set", "Aap ka SMART goal"), tag: "strategy" },
        { k: "grid", id: "plan", q: B("The content plan (one week)", "Content plan (aik hafta)"), rows: 7, points: 6, tag: "strategy", cols: [{ id: "day", label: B("Day", "Din"), options: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] }, { id: "pillar", label: B("Pillar", "Pillar") }, { id: "format", label: B("Format", "Format"), options: ["Reel", "Carousel", "Static post", "Story", "Live", "Poll story"] }, { id: "idea", label: B("Post idea", "Post idea") }, { id: "cta", label: B("Call to action", "Call to action") }], check: calendarChecks },
        { k: "text", id: "caption", q: B("Your best caption of the month", "Mahine ka behtareen caption"), minWords: 15, maxWords: 90, rows: 5, points: 4, rules: captionRules(b, "instagram"), tag: "copy" },
        { k: "text", id: "reply", q: B("Your reply to Sana's complaint", "Sana ki shikayat ka jawab"), minWords: 20, maxWords: 80, rows: 4, points: 4, rules: inbox, tag: "community" },
        ...ab.items.filter((i) => ["cpaA", "cpaB", "winner"].includes(i.id)).map((i) => ({ ...i, id: `ab-${i.id}` })),
        ...fat.items.filter((i) => ["diag", "roas"].includes(i.id)).map((i) => ({ ...i, id: `fat-${i.id}` })),
        { k: "text", id: "next", q: B("Recommendations for next month (4–6 sentences)", "Aglay mahine ki tajaweez (4–6 jumlay)"), minWords: 50, maxWords: 160, rows: 6, points: 6, tag: "report", rules: [
          rule("data", 2, B("Backed by your numbers", "Numbers ki buniyad par"), B("Quote numbers from the results (CPA, CTR, ROAS).", "Nataij ke numbers (CPA, CTR, ROAS) quote karein."), hasNumber),
          rule("creative", 1, B("Deals with the creative", "Creative ka zikr"), B("Say what to do with the ads (refresh, scale the winner, stop the loser).", "Ads ka kya karein (taaza, jeetne wale ko barhayein, haarne wala band)."), has("refresh", "new creative", "winner", "scale", "stop", "pause", "rotate", "new ad")),
          rule("audience", 1, B("Deals with the audience", "Audience ka zikr"), B("Mention audience or retargeting.", "Audience ya retargeting ka zikr."), has("audience", "retarget", "lookalike", "target")),
          rule("goal", 1, B("Sets next month's target", "Aglay mahine ka target"), B("Give a target for next month.", "Aglay mahine ka target dein."), has("target", "goal", "aim", "next month")),
          rule("action", 1, B("Clear actions", "Wazeh iqdamaat"), B("Use clear action verbs: we will…, start…, stop….", "Wazeh alfaz: hum karenge…, shuru…, band…."), has(...CTA.slice(0, 0), "will", "should", "start", "stop", "increase", "reduce", "move", "test")),
        ] },
      ],
    };
  },
};

export const MK_CHALLENGES = [MA, MB, MC, MD, ME];
export { M4 };
