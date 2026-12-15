// Marketing Lab expansion, part 3: Ads Analyst (A/B tests, funnels, fatigue, retargeting, ROAS,
// budget split). Numbers are generated from a seed so every attempt is different.
import type { Activity, Check } from "@/lib/activity/types";
import { B } from "@/lib/activity/grade";
import { aProduct, pickBiz, rand } from "./strategy";

const r2 = (n: number) => Math.round(n * 100) / 100;
const pk = (n: number) => `Rs ${Math.round(n).toLocaleString("en-US")}`;

export const M7: Activity = {
  id: "mk-m7-abtest",
  lab: "marketing",
  code: "M7",
  level: "intermediate",
  kind: "lesson",
  title: B("A/B testing ads", "Ads ki A/B testing"),
  summary: B("Read an A/B test properly: CTR, cost per result, and whether the test is big enough to trust.", "A/B test sahi parhein: CTR, har nateeje ki qeemat, aur kya test bharose layak bara hai."),
  minutes: 15,
  objectives: [B("Calculate CTR and cost per result", "CTR aur cost per result nikalein"), B("Pick a winner for the right goal", "Sahi maqsad ke liye jeetne wala chunein")],
  skills: ["A/B testing", "CTR", "CPA"],
  prereq: [],
  xp: 45,
  passMark: 70,
  mentorStep: "results",
  make(seed) {
    const b = pickBiz(seed);
    const r = rand(seed, "m7");
    const imp = [Math.round(18000 + r() * 6000), Math.round(18000 + r() * 6000)];
    const ctr = [0.011 + r() * 0.006, 0.019 + r() * 0.008];
    const clicks = ctr.map((c, i) => Math.round(imp[i] * c));
    const cvr = [0.07 + r() * 0.03, 0.03 + r() * 0.015];
    const conv = clicks.map((c, i) => Math.max(3, Math.round(c * cvr[i])));
    const spend = [Math.round(9000 + r() * 2000), Math.round(9000 + r() * 2000)];
    const small = r() < 0.5;
    const scale = small ? 0.06 : 1;
    const S = { imp: imp.map((x) => Math.round(x * scale)), clicks: clicks.map((x) => Math.max(1, Math.round(x * scale))), conv: conv.map((x) => Math.max(1, Math.round(x * scale))), spend: spend.map((x) => Math.round(x * scale)) };
    const ctrA = r2((S.clicks[0] / S.imp[0]) * 100);
    const ctrB = r2((S.clicks[1] / S.imp[1]) * 100);
    const cpaA = Math.round(S.spend[0] / S.conv[0]);
    const cpaB = Math.round(S.spend[1] / S.conv[1]);
    return {
      business: b.name,
      brief: { en: `${b.name} tested two ads for ${aProduct(b)}: A (product photo with price) and B (funny Reel). The goal is purchases, not clicks.`, ur: `${b.name} ne ${b.product} ke liye do ads test kiye: A (qeemat ke saath product photo) aur B (mazahiya Reel). Maqsad khareedari hai, clicks nahi.` },
      blocks: [{ k: "table", title: B("Test results (same audience, same dates)", "Test ke nataij (wahi audience, wahi dates)"), head: ["Ad", "Impressions", "Clicks", "Purchases", "Spend"], rows: [["A: photo + price", S.imp[0], S.clicks[0], S.conv[0], pk(S.spend[0])], ["B: funny Reel", S.imp[1], S.clicks[1], S.conv[1], pk(S.spend[1])]] }],
      items: [
        { k: "number", id: "ctrA", q: B("CTR of ad A (%)", "Ad A ka CTR (%)"), answer: ctrA, tol: 0.06, unit: "%", explain: { en: `CTR = clicks ÷ impressions × 100 = ${S.clicks[0]} ÷ ${S.imp[0]} × 100 = ${ctrA}%.`, ur: `CTR = clicks ÷ impressions × 100 = ${ctrA}%.` }, points: 2, tag: "ads" },
        { k: "number", id: "ctrB", q: B("CTR of ad B (%)", "Ad B ka CTR (%)"), answer: ctrB, tol: 0.06, unit: "%", explain: { en: `${S.clicks[1]} ÷ ${S.imp[1]} × 100 = ${ctrB}%.`, ur: `${ctrB}%.` }, points: 1, tag: "ads" },
        { k: "number", id: "cpaA", q: B("Cost per purchase for A (Rs)", "A ki har khareedari ki qeemat (Rs)"), answer: cpaA, tol: Math.max(2, cpaA * 0.01), explain: { en: `Spend ÷ purchases = ${S.spend[0]} ÷ ${S.conv[0]} ≈ Rs ${cpaA}.`, ur: `Spend ÷ purchases ≈ Rs ${cpaA}.` }, points: 2, tag: "ads" },
        { k: "number", id: "cpaB", q: B("Cost per purchase for B (Rs)", "B ki har khareedari ki qeemat (Rs)"), answer: cpaB, tol: Math.max(2, cpaB * 0.01), explain: { en: `${S.spend[1]} ÷ ${S.conv[1]} ≈ Rs ${cpaB}.`, ur: `≈ Rs ${cpaB}.` }, points: 1, tag: "ads" },
        { k: "choice", id: "winner", q: B("For the goal of purchases, which ad did better?", "Khareedari ke maqsad ke liye kaun sa ad behtar?"), options: [{ id: "A", label: B("Ad A", "Ad A") }, { id: "B", label: B("Ad B", "Ad B") }], correct: [cpaA <= cpaB ? "A" : "B"], explain: B("Judge by the goal: the lower cost per purchase wins, even if the other ad gets more clicks.", "Maqsad se faisla: kam cost per purchase jeetta hai, chahe doosre ad ko zyada clicks milein."), points: 2, tag: "ads" },
        { k: "choice", id: "trust", q: B("Can you trust this result enough to move all the budget?", "Kya itna bharosa hai ke poora budget lagayein?"), options: [{ id: "yes", label: B("Yes, the numbers are big enough", "Haan, numbers kaafi bare hain") }, { id: "no", label: B("Not yet: too few purchases; run it longer", "Abhi nahi: khareedari kam; zyada der chalayein") }], correct: [small ? "no" : "yes"], explain: small ? B("With only a handful of purchases, the difference could be luck. Aim for dozens of results per ad before deciding.", "Sirf chand khareedariyon mein farq qismat ho sakta hai. Faislay se pehle har ad ke darjanon nataij.") : B("Dozens of purchases per ad and a clear gap: a reasonable basis for shifting most budget (keep testing new ideas).", "Har ad ke darjanon khareedari aur wazeh farq: zyada budget badalne ki munasib buniyad (naye ideas test karte rahein)."), points: 2, tag: "ads" },
      ],
    };
  },
};

export const M8: Activity = {
  id: "mk-m8-funnel",
  lab: "marketing",
  code: "M8",
  level: "advanced",
  kind: "lesson",
  title: B("Funnel diagnosis", "Funnel diagnosis"),
  summary: B("Find where customers drop off between seeing an ad and buying, and pick the right fix.", "Ad dekhne aur khareedne ke darmiyan customers kahan girte hain, aur sahi hal chunein."),
  minutes: 18,
  objectives: [B("Calculate step-by-step conversion rates", "Har qadam ki conversion rate"), B("Match fixes to funnel stages", "Funnel ke marhalon se hal milayein")],
  skills: ["funnels", "conversion rate", "landing pages"],
  prereq: ["mk-m7-abtest"],
  xp: 55,
  passMark: 70,
  mentorStep: "results",
  make(seed) {
    const b = pickBiz(seed);
    const r = rand(seed, "m8");
    const leak = Math.floor(r() * 3); // 0: ad→click, 1: landing→cart, 2: cart→purchase
    const reach = 60000 + Math.round(r() * 20000);
    const ctr = leak === 0 ? 0.004 : 0.018;
    const clicks = Math.round(reach * ctr);
    const land = Math.round(clicks * 0.82);
    const cartRate = leak === 1 ? 0.025 : 0.12;
    const cart = Math.max(5, Math.round(land * cartRate));
    const buyRate = leak === 2 ? 0.08 : 0.45;
    const buy = Math.max(1, Math.round(cart * buyRate));
    const stages = ["reach", "clicks", "landing", "cart", "purchase"];
    const rates = [clicks / reach, land / clicks, cart / land, buy / cart];
    const bench = [0.012, 0.75, 0.08, 0.35];
    const worst = rates.map((x, i) => x / bench[i]).reduce((a, x, i, arr) => (x < arr[a] ? i : a), 0);
    return {
      business: b.name,
      brief: { en: `${b.name} spent Rs 25,000 on a campaign for ${aProduct(b)} but sales are disappointing. Here is the funnel and typical benchmarks for similar Pakistani shops.`, ur: `${b.name} ne ${b.product} campaign par Rs 25,000 kharch kiye magar sales mayoos kun hain. Yeh funnel aur milte julte Pakistani shops ke aam benchmarks hain.` },
      blocks: [
        { k: "table", title: B("Funnel", "Funnel"), head: ["Stage", "People", "Typical step rate"], rows: [["Saw the ad (reach)", reach.toLocaleString("en-US"), "-"], ["Clicked", clicks.toLocaleString("en-US"), "about 1.2% of reach"], ["Landing page loaded", land.toLocaleString("en-US"), "about 75% of clicks"], ["Added to cart / started WhatsApp order", cart.toLocaleString("en-US"), "about 8% of visitors"], ["Purchased", buy.toLocaleString("en-US"), "about 35% of carts"]] },
      ],
      items: [
        { k: "number", id: "cvr", q: B("What % of landing-page visitors added to cart?", "Landing page ke kitne % visitors ne cart mein dala?"), answer: r2((cart / land) * 100), tol: 0.15, unit: "%", explain: { en: `${cart} ÷ ${land} × 100 = ${r2((cart / land) * 100)}%.`, ur: `${r2((cart / land) * 100)}%.` }, points: 2, tag: "ads" },
        { k: "choice", id: "leak", q: B("Compared with the benchmarks, where is the biggest leak?", "Benchmarks ke muqablay sab se bara rasao kahan?"), options: [{ id: "0", label: B("People see the ad but don't click", "Log ad dekhte hain magar click nahi") }, { id: "1", label: B("Clicks don't turn into page visits", "Clicks page visits nahi bante") }, { id: "2", label: B("Visitors don't add to cart", "Visitors cart mein nahi daalte") }, { id: "3", label: B("Carts are abandoned before paying", "Payment se pehle cart chhor dete hain") }], correct: [String(worst)], explain: B("Divide each step rate by its benchmark: the lowest ratio is the biggest leak.", "Har qadam ki rate ko benchmark se divide karein: sab se kam ratio sab se bara rasao."), points: 3, tag: "ads" },
        { k: "choice", id: "fix", q: B("Which fix targets that leak?", "Kaun sa hal us rasao ko theek karta hai?"), options: [{ id: "0", label: B("New creative and a stronger hook in the first 3 seconds", "Naya creative aur pehle 3 second mein mazboot hook") }, { id: "1", label: B("Faster, mobile-friendly page (images under 1 MB)", "Tez, mobile ke mutabiq page (images 1 MB se kam)") }, { id: "2", label: B("Clear price, real photos, reviews and size guide on the page", "Page par wazeh qeemat, asal photos, reviews aur size guide") }, { id: "3", label: B("Cash on delivery, free delivery threshold and a WhatsApp follow-up", "Cash on delivery, free delivery hadd aur WhatsApp follow-up") }], correct: [String(worst === 1 ? 1 : worst)], explain: B("Fix the stage that leaks: creative for clicks, speed for page loads, trust and clarity for add-to-cart, payment options and follow-up for checkout.", "Rasao wala marhala theek karein: clicks ke liye creative, page ke liye speed, cart ke liye bharosa aur wazahat, checkout ke liye payment options aur follow-up."), points: 3, tag: "ads" },
      ],
    };
    void stages;
  },
};

export const M9: Activity = {
  id: "mk-m9-fatigue",
  lab: "marketing",
  code: "M9",
  level: "advanced",
  kind: "lesson",
  title: B("Ad fatigue, retargeting and ROAS", "Ad fatigue, retargeting aur ROAS"),
  summary: B("Spot a tired ad from its weekly numbers, set up retargeting, and calculate return on ad spend.", "Hafta war numbers se thaka hua ad pehchanein, retargeting set karein, aur ROAS nikalein."),
  minutes: 18,
  objectives: [B("Recognise ad fatigue", "Ad fatigue pehchanein"), B("Build a sensible retargeting audience", "Munasib retargeting audience"), B("Calculate ROAS", "ROAS nikalein")],
  skills: ["frequency", "ad fatigue", "retargeting", "ROAS"],
  prereq: ["mk-m7-abtest"],
  xp: 55,
  passMark: 70,
  mentorStep: "results",
  make(seed) {
    const b = pickBiz(seed);
    const r = rand(seed, "m9");
    const weeks = ["W1", "W2", "W3", "W4", "W5"];
    const freq = [1.4, 2.1, 3.0, 4.2, 5.3].map((f) => r2(f + r() * 0.3));
    const ctr = [2.1, 1.9, 1.4, 0.9, 0.6].map((c) => r2(c + r() * 0.15));
    const spend = 40000 + Math.round(r() * 20000);
    const orders = 18 + Math.round(r() * 14);
    const revenue = orders * b.price;
    return {
      business: b.name,
      brief: { en: `${b.name} has run the same ad to the same audience for five weeks. Results are falling.`, ur: `${b.name} ne paanch hafton se wahi ad wahi audience ko chalaya. Nataij gir rahe hain.` },
      blocks: [
        { k: "bars", title: B("Frequency (times each person saw the ad, cumulative)", "Frequency (har shakhs ne ad kitni baar dekha)"), labels: weeks, series: [{ name: "Frequency", values: freq }] },
        { k: "bars", title: B("CTR %", "CTR %"), labels: weeks, series: [{ name: "CTR %", values: ctr }] },
        { k: "metrics", items: [{ label: B("Total spend", "Kul kharch"), value: pk(spend) }, { label: B("Orders from ads", "Ads se orders"), value: String(orders) }, { label: B("Average order", "Average order"), value: pk(b.price) }] },
      ],
      items: [
        { k: "choice", id: "diag", q: B("What's happening?", "Kya ho raha hai?"), options: [{ id: "fat", label: B("Ad fatigue: people have seen it too often", "Ad fatigue: log bohat baar dekh chuke") }, { id: "season", label: B("It's just a bad season", "Bas bura season hai") }, { id: "budget", label: B("The budget is too small", "Budget bohat kam hai") }], correct: ["fat"], explain: B("Frequency climbing past ~3–4 while CTR keeps falling is the classic sign of ad fatigue.", "Frequency ~3–4 se upar jaye aur CTR girta rahe to yeh ad fatigue ki aam nishani hai."), points: 2, tag: "ads" },
        { k: "choice", id: "fix", multi: true, q: B("Which actions help? Tick all that apply.", "Kaun se iqdamaat madadgar? Sab tick karein."), options: [{ id: "new", label: B("Refresh the creative (new hook, new visual)", "Creative taaza karein (naya hook, nayi visual)") }, { id: "wider", label: B("Widen or change the audience", "Audience barhayein ya badlein") }, { id: "double", label: B("Double the budget on the same ad", "Isi ad par budget dugna") }, { id: "cap", label: B("Rotate 2–3 ads so no single ad is overused", "2–3 ads ghumayein taake koi aik zyada na chale") }], correct: ["new", "wider", "cap"], explain: B("More money on a tired ad buys more of the same fatigue. New creative, fresh audiences and rotation fix it.", "Thake hue ad par zyada paisa wahi thakan khareedta hai. Naya creative, nayi audience aur rotation hal hai."), points: 3, tag: "ads" },
        { k: "choice", id: "retarget", q: B("Best retargeting audience for a sale next week?", "Aglay hafte sale ke liye behtareen retargeting audience?"), options: [{ id: "a", label: B("Everyone in Pakistan aged 18–65", "Pakistan mein 18–65 sab") }, { id: "b", label: B("People who visited the product page or messaged in the last 30 days, excluding recent buyers", "Pichhle 30 din mein product page dekhne ya message karne wale, haal ke khareedar nikaal kar") }, { id: "c", label: B("Only people who already bought last week", "Sirf pichhle hafte ke khareedar") }], correct: ["b"], explain: B("Retargeting = warm people who showed interest but didn't buy. Exclude recent buyers so you don't waste money or annoy them.", "Retargeting = garam log jinhon ne dilchaspi dikhayi magar khareeda nahi. Haal ke khareedar nikaalein taake paisa zaya na ho."), points: 2, tag: "ads" },
        { k: "number", id: "roas", q: B("ROAS (revenue ÷ ad spend), to 2 decimals", "ROAS (revenue ÷ ad spend), 2 decimal tak"), answer: r2(revenue / spend), tol: 0.02, explain: { en: `Revenue = ${orders} × ${pk(b.price)} = ${pk(revenue)}; ROAS = ${pk(revenue)} ÷ ${pk(spend)} = ${r2(revenue / spend)}.`, ur: `ROAS = ${r2(revenue / spend)}.` }, points: 3, tag: "ads" },
      ],
    };
  },
};

export function budgetChecks(total: number): (rows: string[][]) => Check[] {
  return (rows) => {
    const n = rows.map((r) => Number(String(r[1] ?? "").replace(/[^\d.]/g, "")) || 0);
    const sum = n.reduce((a, b) => a + b, 0);
    const [aw, cons, ret] = n;
    const out: Check[] = [];
    out.push(Math.abs(sum - total) <= total * 0.005 ? { ok: true, score: 1, msg: B("Adds up to the budget.", "Budget ke barabar.") } : { ok: false, score: 0, msg: { en: `Your split adds up to Rs ${sum.toLocaleString("en-US")}; it must equal Rs ${total.toLocaleString("en-US")}.`, ur: `Aap ka jama Rs ${sum.toLocaleString("en-US")}; Rs ${total.toLocaleString("en-US")} hona chahiye.` } });
    out.push(ret >= total * 0.15 && ret <= total * 0.35 ? { ok: true, score: 1, msg: B("Retargeting share is sensible (15–35%).", "Retargeting ka hissa munasib (15–35%).") } : { ok: false, score: 0.3, msg: B("Give retargeting 15–35%: warm audiences convert best but are small.", "Retargeting ko 15–35%: garam audience behtar convert karti hai magar chhoti hai.") });
    out.push(aw >= total * 0.2 ? { ok: true, score: 1, msg: B("Enough for new people to discover you.", "Naye logon tak pohanchne ke liye kaafi.") } : { ok: false, score: 0.3, msg: B("Keep at least 20% for awareness, or the funnel dries up.", "Awareness ke liye kam az kam 20%, warna funnel sookh jata hai.") });
    out.push(rows.every((r, i) => i > 2 || (r[2] ?? "").trim().split(/\s+/).length >= 3) ? { ok: true, score: 1, msg: B("Each line has a reason.", "Har line ki wajah.") } : { ok: false, score: 0.5, msg: B("Write a short reason for each stage.", "Har marhale ki mukhtasar wajah likhein.") });
    void cons;
    return out;
  };
}

export const ADS = [M7, M8, M9];
