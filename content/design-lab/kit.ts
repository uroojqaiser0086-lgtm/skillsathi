// Shared pieces for Design Studio exercises: fictional brands, starting layouts and reusable
// tasks for the standard quality checks.
import type { Bi } from "../types";
import type { BrandKit, DTask } from "@/lib/design/exercise";
import { checkAlignment, checkBrand, checkClutter, checkColours, checkContent, checkContrast, checkFonts, checkHierarchy, checkInside, checkOverlap, checkReadable, checkSize, texts, type DResult } from "@/lib/design/checks";
import { blankPage, newId, shapeEl, textEl, type El, type Page, type Project, type SizePreset, SIZES } from "@/lib/design/model";
import { hash32, rng } from "@/lib/lab/random";

export const H = (en: string, ur: string): Bi => ({ en, ur });
/** "a café", "an electronics shop", "an Instagram post", "a university society". */
export const aN = (w: string) => `${/^(?:uni|use|one|eu)/i.test(w) ? "a" : /^[aeiou]/i.test(w) ? "an" : "a"} ${w}`;
export const T3 = (a: Bi, b: Bi, c: Bi): [Bi, Bi, Bi] => [a, b, c];
export const rand = (seed: number, salt: string) => rng(hash32(`${salt}:${seed}`));
export const pick = <T,>(r: () => number, xs: T[]): T => xs[Math.floor(r() * xs.length)];
export const size = (id: string): SizePreset => SIZES.find((s) => s.id === id)!;

export type Brand = BrandKit & {
  id: string;
  kind: string;
  city: string;
  phone: string;
  handle: string;
  offers: string[];
  products: string[];
  graphic: string;
};

export const BRANDS: Brand[] = [
  { id: "chai", name: "Chai Junction", kind: "café", city: "Lahore", phone: "03XX-XXXXXXX", handle: "@chaijunction", colours: ["#0f3d2e", "#f2b632", "#fbf7ee"], fonts: ["poppins", "playfair"], tagline: "Doodh patti, done right", voice: H("Warm, friendly, desi", "Garam joshi, dostana, desi"), offers: ["Buy 1 Get 1 Free on Karak Chai", "20% off all parathas", "Free samosa with every chai"], products: ["Karak Chai", "Doodh Patti", "Aloo Paratha"], graphic: "cup" },
  { id: "zarnish", name: "Zarnish Studio", kind: "clothing brand", city: "Lahore", phone: "03XX-XXXXXXX", handle: "@zarnishstudio", colours: ["#9d174d", "#fdf2f4", "#1f2937"], fonts: ["playfair", "inter"], tagline: "Lawn for every season", voice: H("Elegant, confident", "Nafees, pur-aitmaad"), offers: ["Eid Sale: 30% off", "New Summer Lawn is here", "Flat Rs 1,000 off on 3-piece suits"], products: ["Embroidered Lawn", "Silk Kurta", "Chiffon Dupatta"], graphic: "scissors" },
  { id: "noor", name: "Noor Skin", kind: "skincare brand", city: "Karachi", phone: "03XX-XXXXXXX", handle: "@noorskin.pk", colours: ["#db2777", "#fff1e6", "#f59e0b"], fonts: ["montserrat", "inter"], tagline: "Glow, naturally", voice: H("Fresh, caring, honest", "Taza, khayal rakhne wala, imandar"), offers: ["Vitamin C Serum now Rs 2,450", "Free delivery over Rs 3,000", "Buy 2 get the 3rd free"], products: ["Vitamin C Serum", "Sunscreen SPF 50", "Night Cream"], graphic: "leaf" },
  { id: "bytehub", name: "ByteHub", kind: "electronics shop", city: "Lahore", phone: "03XX-XXXXXXX", handle: "@bytehub", colours: ["#0b1736", "#4f7cff", "#38e0b5"], fonts: ["montserrat", "inter"], tagline: "Tech that works for you", voice: H("Smart, direct", "Smart, seedha"), offers: ["Laptops from Rs 1,45,000", "0% installments for 6 months", "Free laptop bag with every laptop"], products: ["Laptops", "Smartphones", "Earbuds"], graphic: "laptop" },
  { id: "tikka", name: "Smoky Tikka House", kind: "restaurant", city: "Islamabad", phone: "051-XXXXXXX", handle: "@smokytikka", colours: ["#1c1917", "#b91c1c", "#f5e6c8"], fonts: ["impact", "poppins"], tagline: "BBQ the way it should be", voice: H("Bold, hungry, fun", "Dalair, bhook barhane wala, mazedaar"), offers: ["Family Platter Rs 3,999", "Free naan Fridays", "Midnight deal: 25% off"], products: ["Chicken Tikka", "Seekh Kebab", "Mutton Karahi"], graphic: "dish" },
  { id: "codecamp", name: "CodeCamp Karachi", kind: "coding course", city: "Karachi", phone: "03XX-XXXXXXX", handle: "@codecamp.khi", colours: ["#111827", "#22c55e", "#ffffff"], fonts: ["mono", "inter"], tagline: "Learn to code in 12 weeks", voice: H("Motivating, clear", "Hosla dene wala, wazeh"), offers: ["Early bird: Rs 5,000 off", "Free intro class this Saturday", "Scholarships for 10 students"], products: ["Web Development", "Python Basics", "Freelancing with Code"], graphic: "bolt" },
  { id: "greenleaf", name: "Green Leaf Organics", kind: "organic grocer", city: "Islamabad", phone: "03XX-XXXXXXX", handle: "@greenleaf.isb", colours: ["#14532d", "#84cc16", "#fefce8"], fonts: ["georgia", "inter"], tagline: "Fresh from local farms", voice: H("Calm, natural, trustworthy", "Pursukoon, qudrati, bharosemand"), offers: ["Fresh mangoes are back", "Weekly veg box Rs 1,800", "10% off for first order"], products: ["Organic Vegetables", "Desi Honey", "Mangoes"], graphic: "leaf" },
  { id: "filmclub", name: "Campus Film Club", kind: "university society", city: "Lahore", phone: "03XX-XXXXXXX", handle: "@campusfilmclub", colours: ["#1e1b4b", "#a78bfa", "#fde047"], fonts: ["montserrat", "poppins"], tagline: "Stories on the big screen", voice: H("Young, exciting", "Jawan, dilchasp"), offers: ["Short Film Festival", "Open screening night", "Filmmaking workshop"], products: ["Screenings", "Workshops", "Festival"], graphic: "star" },
];

export function brandFor(seed: number, ids?: string[]): Brand {
  const list = ids ? BRANDS.filter((b) => ids.includes(b.id)) : BRANDS;
  return pick(rand(seed, "brand"), list);
}

export const proj = (...pages: Page[]): Project => ({ pages });
export function page(sizeId: string, bg: string, els: El[], name?: string): Page {
  const p = blankPage(size(sizeId), name ?? size(sizeId).label, bg);
  p.els = els;
  return p;
}
export { textEl, shapeEl, newId };

// ---------------------------------------------------------------- reusable tasks
type QKey = "contrast" | "readable" | "inside" | "alignment" | "hierarchy" | "fonts" | "colours" | "overlap" | "clutter";
const Q: Record<QKey, { title: Bi; text: Bi; hints: [Bi, Bi, Bi]; run: (p: Page) => DResult; criterion: string }> = {
  contrast: { title: H("Readable contrast", "Parhne layak contrast"), text: H("Every text must stand out from what's behind it.", "Har text peeche wali cheez se numayan ho."), criterion: "legibility", run: checkContrast, hints: T3(H("Dark text on light backgrounds, or light text on dark ones.", "Halke background par gehra text, ya gehre par halka."), H("Select the text and change its colour, or select the shape behind it and change that.", "Text select karke rang badlein, ya peeche wali shape ka rang."), H("The check needs 4.5:1 for normal text and 3:1 for big headings. The properties panel shows the ratio.", "Normal text ke liye 4.5:1 aur bari headings ke liye 3:1. Properties panel ratio dikhata hai.")) },
  readable: { title: H("Text big enough", "Kaafi bara text"), text: H("No tiny text: people see this on a phone.", "Koi chhota text nahi: log ise phone par dekhte hain."), criterion: "legibility", run: checkReadable, hints: T3(H("Small details still need to be readable on a phone screen.", "Chhoti tafseel bhi phone par parhni chahiye."), H("Select small text and raise its size in the properties panel.", "Chhota text select karke properties panel mein size barhayein."), H("Around 3% of the canvas width is the minimum.", "Canvas ki chaurai ka taqreeban 3% kam se kam hai.")) },
  inside: { title: H("Safe margins", "Safe margins"), text: H("Keep text away from the edges.", "Text ko kinaron se door rakhein."), criterion: "layout", run: (p) => checkInside(p), hints: T3(H("Phones and printers crop the edges.", "Phones aur printers kinare kaat dete hain."), H("Drag text inwards until it's clear of the edges.", "Text ko andar ki taraf kheenchein jab tak kinaron se door na ho."), H("Leave about 4% of the canvas on every side.", "Har taraf canvas ka taqreeban 4% chhorein.")) },
  alignment: { title: H("Line things up", "Cheezon ko line mein"), text: H("Text blocks should share an edge or a centre line.", "Text blocks ka ek kinara ya centre line mushtarik ho."), criterion: "layout", run: checkAlignment, hints: T3(H("Random positions look careless; lined-up edges look professional.", "Bikhri jagahein be-parwahi lagti hain; line mein kinare professional lagte hain."), H("Drag a text box slowly: pink guides appear when edges or centres line up.", "Text box ahista kheenchein: kinare ya centre milne par pink guides aati hain."), H("Or set the same X value for left-aligned text in the properties panel.", "Ya properties panel mein left-aligned text ke liye ek hi X value rakhein.")) },
  hierarchy: { title: H("Clear headline", "Wazeh headline"), text: H("One message should clearly be the most important.", "Ek message wazeh tor par sab se aham ho."), criterion: "hierarchy", run: checkHierarchy, hints: T3(H("What should people read first?", "Log sab se pehle kya parhein?"), H("Make that text much bigger or bolder than the rest.", "Us text ko baqi se kaafi bara ya bold karein."), H("Headline at least 1.5× the next biggest text.", "Headline agle sab se bare text se kam az kam 1.5 guna.")) },
  fonts: { title: H("Two fonts at most", "Zyada se zyada do fonts"), text: H("One font for headings and one for text.", "Ek font headings ke liye aur ek text ke liye."), criterion: "typography", run: (p) => checkFonts(p), hints: T3(H("Many fonts make a design look messy.", "Zyada fonts design ko bikhra dikhate hain."), H("Select each text and pick from the same two fonts.", "Har text select karke wahi do fonts chunein."), H("A bold display or serif for the headline, a clean sans for the rest.", "Headline ke liye bold display ya serif, baqi ke liye saaf sans.")) },
  colours: { title: H("A tidy palette", "Saaf palette"), text: H("Use a small set of colours.", "Kam rang use karein."), criterion: "colour", run: (p) => checkColours(p), hints: T3(H("Fewer colours look more professional.", "Kam rang zyada professional lagte hain."), H("Reuse the same accent colour instead of adding new ones.", "Naye rang ki jagah wahi accent rang dobara use karein."), H("Background + main colour + one accent + text colour is enough.", "Background + main rang + ek accent + text ka rang kaafi hai.")) },
  overlap: { title: H("No overlapping text", "Text aik doosre par nahi"), text: H("Each text needs its own space.", "Har text ki apni jagah ho."), criterion: "layout", run: checkOverlap, hints: T3(H("Overlapping text can't be read.", "Chadha hua text parha nahi jata."), H("Move or resize one of the texts.", "Ek text ko hilayein ya chhota karein."), H("Leave a gap of at least half a line between blocks.", "Blocks ke darmiyan kam az kam aadhi line ka faasla.")) },
  clutter: { title: H("Not cluttered", "Bhara hua nahi"), text: H("Keep the message short and the layout calm.", "Message mukhtasar aur layout pursukoon rakhein."), criterion: "layout", run: (p) => checkClutter(p), hints: T3(H("Every element should earn its place.", "Har cheez ko apni jagah kamani chahiye."), H("Delete extra decorations and shorten long sentences.", "Faltu sajawat hatayein aur lambe jumlay chhote karein."), H("Aim for a headline, one supporting line, details and a call to action.", "Headline, ek supporting line, tafseel aur call to action ka nishana.")) },
};

const EMPTY: DResult = { ok: false, score: 0, code: "empty", msg: H("Add your design first: there's no text on this page yet.", "Pehle design banayein: is page par abhi koi text nahi.") };

export function qtask(key: QKey, pageIdx = 0, points = 2, suffix = ""): DTask {
  const q = Q[key];
  return { id: `${key}${suffix}`, title: suffix ? { en: `${q.title.en} (page ${pageIdx + 1})`, ur: `${q.title.ur} (page ${pageIdx + 1})` } : q.title, text: q.text, hints: q.hints, points, criterion: q.criterion, page: pageIdx, check: (pr) => (!pr.pages[pageIdx] ? { ok: false, score: 0, code: "empty", msg: H("This page is missing.", "Yeh page ghaib hai.") } : texts(pr.pages[pageIdx]).length === 0 ? EMPTY : q.run(pr.pages[pageIdx])) };
}
export const QUALITY: QKey[] = ["contrast", "readable", "inside", "alignment", "hierarchy", "fonts", "colours", "overlap", "clutter"];

export function contentTask(items: { label: string; any: string[] }[], pageIdx: number | "all" = 0, points = 3, id = "content"): DTask {
  return {
    id,
    // Multi-page exercises have several content tasks: name the page so they're not identical.
    title: id !== "content" && pageIdx !== "all" ? H(`Page ${pageIdx + 1}: everything the brief asks for`, `Page ${pageIdx + 1}: brief ki har cheez`) : H("Everything the brief asks for", "Brief ki har cheez"),
    text: { en: `Include: ${items.map((i) => i.label).join(", ")}.`, ur: `Shamil karein: ${items.map((i) => i.label).join(", ")}.` },
    hints: T3(H("Re-read the brief and list what the client wants people to know.", "Brief dobara parhein aur list banayein ke client log ko kya batana chahta hai."), H("Add a text box for each missing item.", "Har missing cheez ke liye text box lagayein."), H(`Use the exact words, for example "${items[0]?.any[0] ?? ""}".`, `Wahi alfaz use karein, jaise "${items[0]?.any[0] ?? ""}".`)),
    points,
    criterion: "content",
    page: pageIdx === "all" ? undefined : pageIdx,
    check: (pr) => checkContent(pageIdx === "all" ? pr.pages : (pr.pages[pageIdx] ?? pr.pages[0]), items),
  };
}

export function sizeTask(sizeId: string, pageIdx = 0): DTask {
  const s = size(sizeId);
  return { id: `size${pageIdx || ""}`, title: H("Right size", "Sahi size"), text: { en: `${s.label}: ${s.w}×${s.h}.`, ur: `${s.label}: ${s.w}×${s.h}.` }, hints: T3(H("Each platform has its own size.", "Har platform ka apna size hai."), H("Use Resize in the top bar.", "Upar Resize use karein."), H(`Pick "${s.label}".`, `"${s.label}" chunein.`)), points: 1, criterion: "layout", page: pageIdx, check: (pr) => checkSize(pr.pages[pageIdx] ?? pr.pages[0], s.w, s.h, s.label) };
}

export function brandTask(kit: BrandKit, pageIdx = 0, points = 3): DTask {
  return { id: `brand${pageIdx || ""}`, title: H("On brand", "Brand ke mutabiq"), text: H("Only brand colours and the two brand fonts.", "Sirf brand ke rang aur do brand fonts."), hints: T3(H("Brand consistency builds trust: every post should look like the same business.", "Brand ki yaksaniyat bharosa banati hai: har post ek hi business ki lage."), H("Use the Brand kit swatches in the colour picker.", "Colour picker mein Brand kit ke rang use karein."), H("Set every text to one of the two brand fonts.", "Har text ko do brand fonts mein se ek par rakhein.")), points, criterion: "brand", page: pageIdx, check: (pr) => (texts(pr.pages[pageIdx] ?? pr.pages[0]).length === 0 ? EMPTY : checkBrand(pr.pages[pageIdx] ?? pr.pages[0], kit)) };
}

export const CTA_WORDS = ["order", "call", "dm", "visit", "book", "register", "shop", "buy", "join", "whatsapp", "apply", "sign up", "enrol", "enroll", "get yours", "try"];
