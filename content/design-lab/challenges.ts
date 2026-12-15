// Design challenges A to E, the capstone branding package, and the daily brief.
import type { DExercise, DTask } from "@/lib/design/exercise";
import { bounds, checkColours, checkContent, checkFonts, checkReadable, colourDistance, minReadable, no, ok, palette, textContrast, texts, type DResult } from "@/lib/design/checks";
import { FONTS, SIZES, type Page, type Project } from "@/lib/design/model";
import { hash32 } from "@/lib/lab/random";
import { BRANDS, CTA_WORDS, H, QUALITY, T3, brandFor, brandTask, contentTask, page, pick, proj, qtask, rand, shapeEl, size, sizeTask, textEl, type Brand, aN } from "./kit";
import { FLAWS, flawed, goodPost, offerKey, someFlaws, tones } from "./layouts";
import { consistencyTask } from "./lessons";

const ctaItem = { label: "a call to action", any: CTA_WORDS };
const MATCH: Record<keyof typeof FLAWS, Parameters<typeof qtask>[0]> = { contrast: "contrast", small: "readable", edge: "inside", misalign: "alignment", fonts: "fonts", colours: "colours", overlap: "overlap", hierarchy: "hierarchy" };

export const CA: DExercise = {
  id: "ds-ch-a-fix",
  code: "Challenge A",
  level: "intermediate",
  kind: "challenge",
  title: H("Fix the Design", "Design theek karein"),
  summary: H("Five problems, no hints about which. Find and fix them without losing the message.", "Paanch masle, koi ishara nahi kaun se. Message khoye baghair dhoond kar theek karein."),
  minutes: 20,
  objectives: [H("Audit a design on your own", "Khud design ka audit")],
  skills: ["critique", "layout", "typography", "colour"],
  prereq: ["ds-w1-wrong"],
  xp: 70,
  passMark: 70,
  make(seed) {
    const b = brandFor(seed);
    const r = rand(seed, "ca");
    const offer = pick(r, b.offers);
    const flaws = someFlaws(r, 5);
    return {
      project: proj(flawed(b, flaws, r, offer)),
      business: b.name,
      brief: { en: `${b.name}'s post goes live in 20 minutes and it has five design problems. Fix them all, and keep the offer ("${offerKey(offer)}") and the call to action.`, ur: `${b.name} ki post 20 minute mein live hogi aur is mein paanch design masle hain. Sab theek karein, aur offer ("${offerKey(offer)}") aur call to action rakhein.` },
      tasks: [...QUALITY.map((k) => ({ ...qtask(k, 0, flaws.some((f) => MATCH[f] === k) ? 3 : 1), criterion: "fixes" })), contentTask([{ label: "the offer", any: [offerKey(offer).toLowerCase()] }, ctaItem], 0, 2)],
    };
  },
};

export const CB: DExercise = {
  id: "ds-ch-b-brand",
  code: "Challenge B",
  level: "intermediate",
  kind: "challenge",
  title: H("Brand on a Budget", "Kam budget mein brand"),
  summary: H("Two formats, one brand: a post and a story that clearly belong together.", "Do formats, ek brand: post aur story jo wazeh tor par saath lagein."),
  minutes: 30,
  objectives: [H("Adapt one design to two formats", "Ek design ko do formats mein dhaalein")],
  skills: ["brand kit", "consistency", "resizing"],
  prereq: ["ds-d7-brand"],
  xp: 80,
  passMark: 70,
  make(seed) {
    const b = brandFor(seed);
    const offer = pick(rand(seed, "cb"), b.offers);
    return {
      project: proj(page("ig-post", "#ffffff", [], "Post"), page("ig-story", "#ffffff", [], "Story")),
      business: b.name,
      kit: b,
      brief: { en: `${b.name} has no designer and a tiny budget. Make an Instagram post AND a matching story for "${offer}", using only the brand kit. Both need the brand name, the offer and a call to action.`, ur: `${b.name} ke paas designer nahi aur budget bohat kam. "${offer}" ke liye Instagram post AUR milti julti story banayein, sirf brand kit se. Dono par brand naam, offer aur call to action.` },
      tasks: [
        brandTask(b, 0, 2),
        { ...brandTask(b, 1, 2), id: "brand-story" },
        { ...consistencyTask(2), title: H("Post and story match", "Post aur story milti hain"), check: (pr: Project) => (fontsMatch(pr) ? ok(H("Same fonts and look.", "Wahi fonts aur andaaz.")) : no("brand", H("The post and the story use different fonts.", "Post aur story mukhtalif fonts use karti hain."), 0.4)) },
        contentTask([{ label: "brand name", any: [b.name.toLowerCase()] }, { label: "the offer", any: [offerKey(offer).toLowerCase()] }, ctaItem], 0, 2, "content-post"),
        contentTask([{ label: "brand name", any: [b.name.toLowerCase()] }, { label: "the offer", any: [offerKey(offer).toLowerCase()] }, ctaItem], 1, 2, "content-story"),
        qtask("contrast", 0, 1, "-1"),
        qtask("contrast", 1, 1, "-2"),
        qtask("hierarchy", 0, 1, "-1"),
        qtask("hierarchy", 1, 1, "-2"),
        qtask("inside", 1, 1, "-2"),
      ],
    };
  },
};
function fontsMatch(pr: Project) {
  const sets = pr.pages.map((p) => [...new Set(texts(p).map((e) => e.font))].sort().join(","));
  return sets.every((s) => s && s === sets[0]);
}

export const CC: DExercise = {
  id: "ds-ch-c-speed",
  code: "Challenge C",
  level: "intermediate",
  kind: "challenge",
  title: H("Speed Brief", "Speed brief"),
  summary: H("Ten minutes, one brief, one post. Real clients don't wait.", "Das minute, ek brief, ek post. Asal client intezar nahi karte."),
  minutes: 10,
  objectives: [H("Work fast without breaking the rules", "Usool toray baghair tezi se kaam")],
  skills: ["speed", "layout"],
  prereq: ["ds-d5-post"],
  xp: 60,
  passMark: 70,
  make(seed) {
    const b = brandFor(seed);
    const r = rand(seed, "cc");
    const fmt = pick(r, ["ig-post", "ig-story", "banner"]);
    const offer = pick(r, b.offers);
    return {
      project: proj(page(fmt, "#ffffff", [])),
      business: b.name,
      timerMin: 10,
      brief: { en: `10-minute brief: ${size(fmt).label} for ${b.name}, "${offer}", with a call to action and ${b.handle}.`, ur: `10 minute ka brief: ${b.name} ke liye ${size(fmt).label}, "${offer}", call to action aur ${b.handle} ke saath.` },
      tasks: [contentTask([{ label: "the offer", any: [offerKey(offer).toLowerCase()] }, ctaItem, { label: b.handle, any: [b.handle.toLowerCase()] }]), qtask("contrast", 0, 2), qtask("readable"), qtask("hierarchy", 0, 2), qtask("inside"), qtask("alignment"), qtask("overlap")],
    };
  },
};

function strictContrast(p: Page): DResult {
  for (const e of texts(p)) {
    const c = textContrast(p, e);
    if (!c) return no("contrast", { en: `"${(e.text ?? "").slice(0, 24)}" sits directly on a photo. Put a solid box (at least 85% opacity) behind it so everyone can read it.`, ur: `"${(e.text ?? "").slice(0, 24)}" seedha photo par hai. Iske peeche solid box (kam az kam 85% opacity) rakhein taake sab parh saken.` }, 0.3);
    if (c.ratio < 4.5) return no("contrast", { en: `"${(e.text ?? "").slice(0, 24)}" has contrast ${c.ratio.toFixed(1)}:1. For accessibility, aim for 4.5:1 on all text.`, ur: `"${(e.text ?? "").slice(0, 24)}" ka contrast ${c.ratio.toFixed(1)}:1 hai. Accessibility ke liye har text par 4.5:1.` }, 0.4);
  }
  return ok(H("Every text passes 4.5:1, even on the photo.", "Har text 4.5:1 paas karta hai, photo par bhi."));
}

export const CD: DExercise = {
  id: "ds-ch-d-access",
  code: "Challenge D",
  level: "advanced",
  kind: "challenge",
  title: H("Accessibility Check", "Accessibility check"),
  summary: H("Make a photo-heavy banner readable for everyone, including people with weak eyesight.", "Photo wale banner ko sab ke liye parhne layak banayein, kamzor nazar walon ke liye bhi."),
  minutes: 20,
  objectives: [H("Design for people with low vision", "Kamzor nazar walon ke liye design"), H("Put text safely on photos", "Photo par text mehfooz tareeqay se")],
  skills: ["accessibility", "contrast", "legibility"],
  prereq: ["ds-d2-contrast"],
  xp: 80,
  passMark: 70,
  make(seed) {
    const b = brandFor(seed, ["greenleaf", "tikka", "zarnish", "chai"]);
    const photo = { greenleaf: "sample:nature", tikka: "sample:food", zarnish: "sample:fabric", chai: "sample:food" }[b.id as "chai"];
    const t = tones(b);
    const pg = page("banner", "#ffffff", [
      { id: "photo", type: "image", src: photo, x: 0, y: 0, w: 1200, h: 400, rot: 0, opacity: 1, fill: "#000000" },
      textEl({ id: "h", text: b.offers[0], x: 70, y: 90, w: 760, h: 120, size: 64, weight: 800, font: b.fonts[0] as never, color: "#ffffff" }),
      textEl({ id: "s", text: `${b.tagline}. Visit us in ${b.city} or order at ${b.handle}`, x: 70, y: 240, w: 760, h: 60, size: 14, weight: 400, font: b.fonts[1] as never, color: "#d1d5db" }),
      shapeEl("rect", { id: "pill", x: 900, y: 300, w: 230, h: 64, radius: 32, fill: t.accent }),
      textEl({ id: "c", text: "Order now", x: 900, y: 315, w: 230, h: 36, size: 26, weight: 600, font: b.fonts[1] as never, color: "#ffffff", align: "center" }),
    ]);
    return {
      project: proj(pg),
      business: b.name,
      brief: { en: `${b.name}'s website banner looks nice but many customers (older people, phones in sunlight) can't read it. Make every text pass 4.5:1 contrast, nothing smaller than about 4% of the banner height... and keep it attractive.`, ur: `${b.name} ka website banner acha lagta hai magar bohat se customers (buzurg, dhoop mein phone) parh nahi sakte. Har text 4.5:1 contrast paas kare, koi text banner ki oonchai ke 4% se chhota na ho, aur khoobsurti barqarar rahe.` },
      tasks: [
        { id: "strict", title: H("Everyone can read it", "Sab parh saken"), text: H("4.5:1 contrast on every text, including on the photo.", "Har text par 4.5:1 contrast, photo par bhi."), points: 5, criterion: "legibility", hints: T3(H("Text straight on a photo is unpredictable.", "Seedha photo par text ka koi bharosa nahi."), H("Add a rectangle behind the text, send it backward, and make it dark (or light) and nearly opaque.", "Text ke peeche rectangle lagayein, peeche bhejein, aur gehra (ya halka) aur taqreeban thos karein."), H("Then check the CTA button colours too.", "Phir CTA button ke rang bhi check karein.")), check: (pr) => strictContrast(pr.pages[0]) },
        { id: "bigger", title: H("Large enough text", "Kaafi bara text"), text: H("No text smaller than about 16px on this 1200×400 banner.", "1200×400 banner par koi text taqreeban 16px se chhota nahi."), points: 2, criterion: "legibility", hints: T3(H("Small grey text is the hardest to read.", "Chhota grey text sab se mushkil hai."), H("Raise the small line to at least 16px... more is better.", "Chhoti line ko kam az kam 16px... zyada behtar."), H("Shorten it if it no longer fits.", "Fit na ho to mukhtasar karein.")), check: (pr) => {
          const p = pr.pages[0];
          const bad = texts(p).find((e) => (e.size ?? 0) < Math.max(minReadable(p), p.h * 0.04) * 1.05);
          return bad ? no("small_text", H(`"${(bad.text ?? "").slice(0, 24)}" is still too small.`, `"${(bad.text ?? "").slice(0, 24)}" abhi bhi chhota hai.`), 0.4) : ok(H("All text is a comfortable size.", "Tamam text munasib size ka hai."));
        } },
        { ...qtask("inside", 0, 1), criterion: "layout" },
        { ...qtask("overlap", 0, 1), criterion: "layout" },
        contentTask([{ label: "the offer", any: [offerKey(b.offers[0]).toLowerCase()] }, ctaItem], 0, 2),
      ],
    };
  },
};

type Fb = { id: string; msg: { en: string; ur: string }; prep?: (p: Page, b: Brand) => void; check: (p: Page, b: Brand, orig: Page) => DResult };
const FEEDBACK: Fb[] = [
  { id: "bigger", msg: H("Can you make the offer bigger? It's the main thing.", "Offer bara kar dein? Yehi asal cheez hai."), check: (p, _b, o) => { const h = p.els.find((e) => e.id === "headline"); const oh = o.els.find((e) => e.id === "headline")!; return h && (h.size ?? 0) >= (oh.size ?? 0) * 1.15 ? ok(H("Offer is bigger.", "Offer bara hai.")) : no("hierarchy", H("The offer still isn't noticeably bigger (about 15% or more).", "Offer abhi bhi numayan tor par bara nahi (taqreeban 15% ya zyada)."), 0.3); } },
  { id: "whatsapp", msg: H("Please add our WhatsApp number, people keep asking.", "Hamara WhatsApp number dal dein, log poochte rehte hain."), prep: (p) => { p.els = p.els.filter((e) => e.id !== "details"); }, check: (p, b) => checkContent(p, [{ label: "WhatsApp number", any: [b.phone] }]) },
  { id: "button", msg: H("The grey button looks dull. Use our main brand colour.", "Grey button phika lagta hai. Hamara main brand rang use karein."), prep: (p) => { const btn = p.els.find((e) => e.id === "btn"); if (btn) btn.fill = "#6b7280"; }, check: (p, b) => { const btn = p.els.find((e) => e.id === "btn"); return btn && b.colours.some((c) => colourDistance(c, btn.fill) < 20) ? ok(H("Button is on brand.", "Button brand ke rang mein.")) : no("brand", H("The button still isn't a brand colour.", "Button abhi bhi brand ka rang nahi."), 0.3); } },
  { id: "cta", msg: H('Change the button text to "Order now", it\'s shorter.', 'Button ka text "Order now" kar dein, chhota hai.'), check: (p) => checkContent(p, [{ label: '"Order now"', any: ["order now"] }]) },
  { id: "deco", msg: H("Remove that big circle in the corner, it distracts.", "Kone wala bara gol hata dein, dhyan bhatkata hai."), check: (p) => (p.els.some((e) => e.id === "deco" && !e.hidden) ? no("clutter", H("The decoration circle is still there.", "Sajawat wala gol abhi bhi hai."), 0) : ok(H("Removed.", "Hata diya."))) },
  { id: "logo", msg: H("Move our icon to the top-right corner.", "Hamara icon upar daayen kone mein le jayein."), check: (p) => { const l = p.els.find((e) => e.id === "logo"); if (!l) return no("missing_content", H("The icon is gone: keep it, just move it.", "Icon ghaib hai: rakhein, bas jagah badlein."), 0); const b = bounds(l); return (b.x1 + b.x2) / 2 > p.w * 0.65 && (b.y1 + b.y2) / 2 < p.h * 0.3 ? ok(H("Icon moved.", "Icon ki jagah badal gayi.")) : no("margin", H("The icon isn't in the top-right yet.", "Icon abhi upar daayen nahi."), 0.3); } },
];

export const CE: DExercise = {
  id: "ds-ch-e-client",
  code: "Challenge E",
  level: "advanced",
  kind: "challenge",
  title: H("Client Revisions", "Client ki tabdeeliyan"),
  summary: H("The client sent feedback on your draft. Make every change without breaking the design.", "Client ne draft par feedback bheja. Har tabdeeli karein, design toray baghair."),
  minutes: 20,
  objectives: [H("Act on client feedback precisely", "Client feedback par bilkul theek amal"), H("Keep quality while making changes", "Tabdeeli karte hue mayaar barqarar")],
  skills: ["client feedback", "revisions"],
  prereq: ["ds-d5-post"],
  xp: 80,
  passMark: 70,
  make(seed) {
    const b = brandFor(seed);
    const r = rand(seed, "ce");
    const pool = [...FEEDBACK];
    const chosen: Fb[] = [];
    while (chosen.length < 4) chosen.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    const pg = goodPost(b);
    for (const f of chosen) f.prep?.(pg, b);
    const orig: Page = JSON.parse(JSON.stringify(pg));
    return {
      project: proj(pg),
      business: b.name,
      feedback: chosen.map((f) => f.msg),
      brief: { en: `This is your first draft for ${b.name}. The client replied on WhatsApp with ${chosen.length} changes (shown below). Make every change and keep the design clean.`, ur: `Yeh ${b.name} ke liye aap ka pehla draft hai. Client ne WhatsApp par ${chosen.length} tabdeeliyan bhejin (neeche). Har tabdeeli karein aur design saaf rakhein.` },
      tasks: [
        ...chosen.map((f, i) => ({ id: `fb-${f.id}`, title: { en: `Change ${i + 1}`, ur: `Tabdeeli ${i + 1}` }, text: f.msg, points: 3, criterion: "revisions", hints: T3(H("Re-read the client's exact words.", "Client ke bilkul alfaz dobara parhein."), H("Change only what was asked.", "Sirf woh badlein jo kaha gaya."), H("Then check the design rules still pass.", "Phir check karein ke design rules ab bhi paas hain.")) as [typeof f.msg, typeof f.msg, typeof f.msg], check: (pr: Project) => f.check(pr.pages[0], b, orig) }) as DTask),
        qtask("contrast"),
        qtask("inside"),
        qtask("overlap"),
        qtask("alignment"),
      ],
    };
  },
};

// ---------------------------------------------------------------- capstone: branding package
function logoTask(): DTask {
  return {
    id: "logo",
    title: H("A logo that works small", "Chhota ho kar bhi chalne wala logo"),
    text: H("Business name readable at small size, at most 3 colours, simple shapes.", "Business ka naam chhota ho kar bhi parha jaye, zyada se zyada 3 rang, saada shapes."),
    page: 0,
    points: 5,
    criterion: "logo",
    hints: T3(H("Logos appear as tiny profile pictures.", "Logo chhoti profile picture ki tarah dikhte hain."), H("Big, bold name; one simple icon; two or three colours.", "Bara, bold naam; ek saada icon; do ya teen rang."), H("Name at least 8% of the logo width tall.", "Naam logo ki chaurai ka kam az kam 8% ooncha.")),
    check: (pr) => {
      const p = pr.pages[0];
      const ts = texts(p);
      if (!ts.length) return no("empty", H("Add the business name to the logo.", "Logo mein business ka naam lagayein."));
      const big = Math.max(...ts.map((e) => e.size ?? 0));
      if (big < p.w * 0.08) return no("small_text", H("The name will be unreadable as a profile picture. Make it bigger.", "Profile picture mein naam parha nahi jayega. Bara karein."), 0.4);
      const c = checkColours(p, 3);
      if (!c.ok) return { ...c, score: 0.5 };
      const f = checkFonts(p, 2);
      if (!f.ok) return { ...f, score: 0.6 };
      const n = p.els.filter((e) => !e.hidden).length;
      if (n > 6) return no("clutter", H(`${n} elements is too complex for a logo. Keep it to a few.`, `Logo ke liye ${n} cheezein bohat hain. Chand rakhein.`), 0.6);
      return ok(H("Simple, readable logo.", "Saada, parhne layak logo."));
    },
  };
}

function paletteConsistent(): DTask {
  return {
    id: "system",
    title: H("One visual identity", "Ek visual pehchan"),
    text: H("All four pages use the logo's colours and the same fonts.", "Charon pages logo ke rang aur wahi fonts use karein."),
    points: 5,
    criterion: "brand",
    hints: T3(H("A brand is recognised by repetition.", "Brand dohrane se pehchana jata hai."), H("Pick your palette on the logo, then reuse only those colours.", "Logo par palette chunein, phir sirf wohi rang dobara."), H("Use the same heading and body fonts on every page.", "Har page par wahi heading aur body fonts.")),
    check: (pr) => {
      const [logo, ...rest] = pr.pages;
      const base = palette(logo);
      const neutral = ["#ffffff", "#000000", "#111827", "#f9fafb"];
      for (const p of rest) {
        const off = palette(p).filter((c) => !base.some((x) => colourDistance(x, c) < 32) && !neutral.some((x) => colourDistance(x, c) < 32));
        if (off.length) return no("brand", { en: `${p.name} uses ${off.join(", ")}, which isn't in the logo palette.`, ur: `${p.name} ${off.join(", ")} use karta hai, jo logo palette mein nahi.` }, 0.5);
      }
      const fonts = new Set(pr.pages.flatMap((p) => texts(p).map((e) => e.font)));
      if (fonts.size > 2) return no("fonts", { en: `Across the package you used ${fonts.size} fonts. Keep the same two.`, ur: `Poore package mein ${fonts.size} fonts. Wahi do rakhein.` }, 0.5);
      return ok(H("Consistent colours and fonts across the package.", "Poore package mein yaksaan rang aur fonts."));
    },
  };
}

export const CAP: DExercise = {
  id: "ds-capstone",
  code: "Capstone",
  level: "advanced",
  kind: "capstone",
  title: H("Capstone: branding package", "Capstone: branding package"),
  summary: H("Create a logo, an Instagram post, a story and a business card for a new business, as one identity.", "Naye business ke liye logo, Instagram post, story aur business card, ek pehchan ke tor par."),
  minutes: 90,
  objectives: [H("Build a small visual identity", "Chhoti visual pehchan banayein"), H("Apply it across formats", "Use mukhtalif formats par lagayein"), H("Present your reasoning", "Apni soch pesh karein")],
  skills: ["logo", "branding", "consistency", "layout", "presentation"],
  prereq: ["ds-d9-carousel"],
  xp: 150,
  passMark: 70,
  make(seed) {
    const r = rand(seed, "cap");
    const clients = [
      { name: "Bloom Bakery", kind: "home bakery", city: "Lahore", audience: "families and office workers", product: "fresh cupcakes and bread", phone: "03XX-XXXXXXX", contact: "@bloombakery.pk" },
      { name: "Rang Textiles", kind: "handmade textile studio", city: "Multan", audience: "young women who love traditional crafts", product: "hand-block printed dupattas", phone: "03XX-XXXXXXX", contact: "@rangtextiles" },
      { name: "FitZone Gym", kind: "neighbourhood gym", city: "Karachi", audience: "students and young professionals", product: "monthly memberships and personal training", phone: "03XX-XXXXXXX", contact: "@fitzone.khi" },
      { name: "Kitab Ghar", kind: "second-hand bookshop", city: "Islamabad", audience: "students and readers on a budget", product: "affordable used books", phone: "03XX-XXXXXXX", contact: "@kitabghar.isb" },
    ];
    const c = pick(r, clients);
    const nm = c.name.toLowerCase();
    return {
      project: proj(page("logo", "#ffffff", [], "Logo"), page("ig-post", "#ffffff", [], "Instagram post"), page("ig-story", "#ffffff", [], "Story"), page("business-card", "#ffffff", [], "Business card")),
      business: c.name,
      brief: { en: `New client: ${c.name}, ${aN(c.kind)} in ${c.city} selling ${c.product} to ${c.audience}. They need a starter brand: (1) a logo, (2) a launch Instagram post with an opening offer and a call to action, (3) a story, (4) a business card with phone ${c.phone} and ${c.contact}. Choose a palette (3 colours) and two fonts that fit the audience, use them everywhere, and explain your choices.`, ur: `Naya client: ${c.name}, ${c.city} mein ${c.kind}, ${c.audience} ko ${c.product} bechta hai. Unhein starter brand chahiye: (1) logo, (2) opening offer aur call to action wali launch Instagram post, (3) story, (4) business card phone ${c.phone} aur ${c.contact} ke saath. Audience ke mutabiq palette (3 rang) aur do fonts chunein, har jagah use karein, aur apne faislay samjhayein.` },
      tasks: [
        logoTask(),
        contentTask([{ label: "business name", any: [nm] }], 0, 1, "logo-name"),
        paletteConsistent(),
        contentTask([{ label: "business name", any: [nm] }, { label: "an opening offer (e.g. % off, free, launch)", any: ["%", "off", "free", "launch", "opening", "rs"] }, ctaItem], 1, 3, "post-content"),
        { ...qtask("contrast", 1, 1, "-2"), criterion: "legibility" },
        { ...qtask("hierarchy", 1, 2, "-2") },
        { ...qtask("alignment", 1, 1, "-2") },
        { ...qtask("inside", 1, 1, "-2") },
        contentTask([{ label: "business name", any: [nm] }, ctaItem], 2, 2, "story-content"),
        { ...qtask("contrast", 2, 1, "-3"), criterion: "legibility" },
        { ...qtask("inside", 2, 1, "-3") },
        contentTask([{ label: "business name", any: [nm] }, { label: "phone", any: [c.phone] }, { label: c.contact, any: [c.contact.toLowerCase()] }], 3, 3, "card-content"),
        { ...qtask("contrast", 3, 1, "-4"), criterion: "legibility" },
        { ...qtask("readable", 3, 1, "-4"), criterion: "legibility" },
        { ...qtask("inside", 3, 1, "-4") },
        { ...sizeTask("business-card", 3), id: "size-card" },
      ],
      rationale: { prompt: H("Brand story for the client: who it's for, why these colours and fonts, and how the four pieces work together.", "Client ke liye brand story: kis ke liye, yeh rang aur fonts kyun, aur chaar cheezein mil kar kaise kaam karti hain."), minWords: 60, maxWords: 220, points: 6, mustMention: [c.audience.split(" ")[0]] },
    };
  },
};

// ---------------------------------------------------------------- daily brief (same brief for everyone, changes at midnight PKT)
export const DAY0 = Date.UTC(2026, 0, 1);
export function pkDayIndex(now = Date.now()) {
  return Math.floor((now + 5 * 3600_000 - DAY0) / 86_400_000);
}
export function dayLabel(day: number) {
  const d = new Date(DAY0 + day * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function dailyExercise(day: number): DExercise {
  const r = rand(hash32(`daily:${day}`), "daily");
  const b = pick(r, BRANDS);
  const fmt = pick(r, ["ig-post", "ig-story", "ig-portrait", "fb-cover", "yt-thumb", "poster-a4", "banner"]);
  const goal = pick(r, [...b.offers, ...b.products.map((p) => `Introducing ${p}`)]);
  const s = SIZES.find((x) => x.id === fmt)!;
  return {
    id: `ds-daily-${day}`,
    code: "Daily",
    level: "intermediate",
    kind: "daily",
    title: { en: `Daily brief · ${dayLabel(day)}`, ur: `Aaj ka brief · ${dayLabel(day)}` },
    summary: { en: `${s.label} for ${b.name}: "${goal}".`, ur: `${b.name} ke liye ${s.label}: "${goal}".` },
    minutes: 15,
    objectives: [H("Practise a real brief every day", "Har din ek asal brief ki practice")],
    skills: ["daily practice"],
    prereq: [],
    xp: 20,
    passMark: 70,
    make: () => ({
      project: proj(page(fmt, "#ffffff", [])),
      business: b.name,
      kit: b,
      brief: { en: `Today's brief (same for every learner, new one at midnight Pakistan time): ${aN(s.label)} (${s.w}×${s.h}) for ${b.name}, ${aN(b.kind)} in ${b.city}. Message: "${goal}". Include the brand name and a call to action. Brand colours ${b.colours.join(", ")}; fonts ${b.fonts.map((f) => FONTS[f as keyof typeof FONTS].label.split(" (")[0]).join(" + ")}.`, ur: `Aaj ka brief (har learner ke liye ek jaisa, naya aadhi raat Pakistan waqt): ${b.name} (${b.city} k${aN(b.kind)}) ke liye ${s.label} (${s.w}×${s.h}). Message: "${goal}". Brand naam aur call to action shamil karein. Brand rang ${b.colours.join(", ")}.` },
      tasks: [contentTask([{ label: "brand name", any: [b.name.toLowerCase()] }, { label: "the message", any: [offerKey(goal).toLowerCase()] }, ctaItem]), brandTask(b, 0, 2), qtask("contrast", 0, 2), qtask("readable"), qtask("hierarchy"), qtask("inside"), qtask("alignment"), qtask("overlap")],
    }),
  };
}

export const CHALLENGES = [CA, CB, CC, CD, CE];
export { checkReadable };
