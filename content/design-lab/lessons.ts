// Design Studio lessons in three levels, plus "What's Wrong With This Design".
import type { DExercise, DTask } from "@/lib/design/exercise";
import { bounds, no, ok, texts } from "@/lib/design/checks";
import { FONTS, type Page, type Project } from "@/lib/design/model";
import { CTA_WORDS, H, T3, brandFor, brandTask, contentTask, page, proj, qtask, rand, shapeEl, sizeTask, textEl, QUALITY, aN } from "./kit";
import { FLAWS, flawed, offerKey, someFlaws, tones } from "./layouts";

const offerItem = (o: string) => ({ label: `the offer ("${offerKey(o)}")`, any: [offerKey(o).toLowerCase(), o.toLowerCase()] });
const ctaItem = { label: "a call to action (Order, Call, DM, Visit…)", any: CTA_WORDS };

export const D1: DExercise = {
  id: "ds-d1-hierarchy",
  code: "D1",
  level: "beginner",
  kind: "lesson",
  title: H("Canvas, text and hierarchy", "Canvas, text aur hierarchy"),
  summary: H("Add a business name and an offer, and make the offer the clear headline.", "Business ka naam aur offer lagayein, aur offer ko wazeh headline banayein."),
  minutes: 10,
  objectives: [H("Add and edit text boxes", "Text boxes lagayein aur edit karein"), H("Create a visual hierarchy with size and weight", "Size aur weight se visual hierarchy banayein")],
  skills: ["text", "hierarchy", "margins"],
  prereq: [],
  xp: 30,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed);
    const t = tones(b);
    const pg = page("ig-post", t.light, [shapeEl("rect", { id: "band", x: 0, y: 980, w: 1080, h: 100, fill: t.dark }), { id: "icon", type: "graphic", graphic: b.graphic, x: 860, y: 80, w: 140, h: 140, rot: 0, opacity: 1, fill: t.dark }]);
    return {
      project: proj(pg),
      business: b.name,
      brief: { en: `${b.name} (${b.kind}, ${b.city}) wants a simple Instagram post announcing: "${b.offers[0]}". Add the business name and the offer. The offer is the most important message.`, ur: `${b.name} (${b.kind}, ${b.city}) ek saada Instagram post chahta hai: "${b.offers[0]}". Business ka naam aur offer lagayein. Offer sab se aham message hai.` },
      tasks: [contentTask([{ label: "the business name", any: [b.name.toLowerCase()] }, offerItem(b.offers[0])]), qtask("hierarchy"), qtask("readable"), qtask("inside"), qtask("contrast")],
    };
  },
};

export const D2: DExercise = {
  id: "ds-d2-contrast",
  code: "D2",
  level: "beginner",
  kind: "lesson",
  title: H("Colour and contrast", "Rang aur contrast"),
  summary: H("Rescue a post whose text disappears into the background, using a small palette.", "Aisi post bachayein jis ka text background mein gum ho jata hai, kam rangon ke saath."),
  minutes: 12,
  objectives: [H("Check contrast between text and background", "Text aur background ka contrast check karein"), H("Work with a limited palette", "Mehdood palette ke saath kaam")],
  skills: ["colour", "contrast", "palette"],
  prereq: ["ds-d1-hierarchy"],
  xp: 30,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed);
    const r = rand(seed, "d2");
    const pg = flawed(b, ["contrast", "colours"], r);
    return {
      project: proj(pg),
      business: b.name,
      brief: { en: `A junior designer made this post for ${b.name}. Some text is nearly invisible and there are too many colours. Fix it so it's easy to read and uses a tidy palette.`, ur: `${b.name} ke liye junior designer ne yeh post banayi. Kuch text taqreeban nazar nahi aata aur rang bohat hain. Isay theek karein taake parhna aasaan ho aur palette saaf ho.` },
      tasks: [qtask("contrast", 0, 3), qtask("colours", 0, 2), contentTask([ctaItem], 0, 1, "cta")],
    };
  },
};

export const D3: DExercise = {
  id: "ds-d3-align",
  code: "D3",
  level: "beginner",
  kind: "lesson",
  title: H("Alignment and spacing", "Alignment aur spacing"),
  summary: H("Line everything up, give each text room, and pull text back from the edges.", "Sab kuch line mein lagayein, har text ko jagah dein, aur text kinaron se wapas layein."),
  minutes: 12,
  objectives: [H("Use snapping guides to align", "Snapping guides se align karein"), H("Keep safe margins and spacing", "Safe margins aur spacing rakhein")],
  skills: ["alignment", "spacing", "margins"],
  prereq: ["ds-d1-hierarchy"],
  xp: 30,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed);
    const pg = flawed(b, ["misalign", "overlap", "edge"], rand(seed, "d3"));
    return {
      project: proj(pg),
      business: b.name,
      brief: { en: `This ${b.name} post feels messy: things don't line up, two texts collide and the headline is cut off. Tidy the layout.`, ur: `${b.name} ki yeh post bikhri lagti hai: cheezein line mein nahi, do text takra rahe hain aur headline kat rahi hai. Layout saaf karein.` },
      tasks: [qtask("alignment", 0, 3), qtask("overlap", 0, 2), qtask("inside", 0, 2)],
    };
  },
};

export const D4: DExercise = {
  id: "ds-d4-fonts",
  code: "D4",
  level: "beginner",
  kind: "lesson",
  title: H("Fonts that work together", "Fonts jo saath chalein"),
  summary: H("Cut four fonts down to a matching pair and bring back a clear headline.", "Chaar fonts ko ek mel khaate jore tak kam karein aur wazeh headline wapas layein."),
  minutes: 10,
  objectives: [H("Pair a heading font with a body font", "Heading font ko body font ke saath milayein"), H("Use size and weight for emphasis", "Zor ke liye size aur weight")],
  skills: ["typography", "font pairing", "hierarchy"],
  prereq: ["ds-d1-hierarchy"],
  xp: 30,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed);
    const pg = flawed(b, ["fonts", "hierarchy"], rand(seed, "d4"));
    return {
      project: proj(pg),
      business: b.name,
      brief: { en: `${b.name}'s post uses four fonts and nothing stands out. Use two fonts (${b.fonts.map((f) => FONTS[f as keyof typeof FONTS].label.split(" (")[0]).join(" + ")} suit this brand) and make the offer the headline.`, ur: `${b.name} ki post chaar fonts use karti hai aur kuch numayan nahi. Do fonts use karein aur offer ko headline banayein.` },
      tasks: [qtask("fonts", 0, 3), qtask("hierarchy", 0, 3), qtask("readable", 0, 1)],
    };
  },
};

export const D5: DExercise = {
  id: "ds-d5-post",
  code: "D5",
  level: "intermediate",
  kind: "lesson",
  title: H("A social post that sells", "Social post jo bechay"),
  summary: H("Design an Instagram post from a client brief: offer, call to action and contact, all following the design rules.", "Client brief se Instagram post: offer, call to action aur rabta, tamam design rules ke saath."),
  minutes: 20,
  objectives: [H("Turn a brief into a layout", "Brief ko layout mein badlein"), H("Write a clear call to action", "Wazeh call to action likhein")],
  skills: ["layout", "call to action", "social media"],
  prereq: ["ds-d2-contrast", "ds-d3-align"],
  xp: 45,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed);
    const r = rand(seed, "d5");
    const offer = b.offers[Math.floor(r() * b.offers.length)];
    return {
      project: proj(page("ig-post", "#ffffff", [])),
      business: b.name,
      brief: { en: `Client: ${b.name}, ${aN(b.kind)} in ${b.city}. Brand voice: ${b.voice.en}. They want an Instagram post for: "${offer}". It must show the business name, the offer, a call to action and their WhatsApp number (${b.phone}). Brand colours: ${b.colours.join(", ")}.`, ur: `Client: ${b.name}, ${b.city} k${aN(b.kind)}. Brand ka andaaz: ${b.voice.ur}. Unhein "${offer}" ke liye Instagram post chahiye. Business ka naam, offer, call to action aur WhatsApp number (${b.phone}) lazmi. Brand rang: ${b.colours.join(", ")}.` },
      tasks: [contentTask([{ label: "business name", any: [b.name.toLowerCase()] }, offerItem(offer), ctaItem, { label: "WhatsApp number", any: [b.phone] }]), ...QUALITY.map((k) => qtask(k, 0, k === "contrast" || k === "hierarchy" ? 2 : 1))],
    };
  },
};

export const D6: DExercise = {
  id: "ds-d6-poster",
  code: "D6",
  level: "intermediate",
  kind: "lesson",
  title: H("Event poster", "Event poster"),
  summary: H("Make an A4 poster for a campus event that people can read from across a corridor.", "Campus event ka A4 poster banayein jo corridor ke paar se parha ja sake."),
  minutes: 25,
  objectives: [H("Organise many details without clutter", "Bohat si tafseel ko bina bheer ke tarteeb dein"), H("Design for print size", "Print size ke liye design")],
  skills: ["poster", "information hierarchy", "print"],
  prereq: ["ds-d5-post"],
  xp: 50,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed, ["filmclub", "codecamp"]);
    const r = rand(seed, "d6");
    // A real event (not a discount), with its offer separate, on a future date whose weekday is right.
    const ev = EVENTS[b.id] ?? EVENTS.filmclub;
    const event = ev.names[Math.floor(r() * ev.names.length)];
    const day = futureDay(14 + Math.floor(r() * 35));
    const time = ["5:00 PM", "6:30 PM", "4:00 PM"][Math.floor(r() * 3)];
    const venue = b.id === "filmclub" ? "Main Auditorium" : "Lab 3, Block B";
    return {
      project: proj(page("ig-post", "#ffffff", [], "Poster")),
      business: b.name,
      brief: { en: `${b.name} is running "${event}" on ${day} at ${time}, ${venue}, ${b.city}. Offer: ${ev.offer}. Registration via ${b.handle}. Make an A4 poster (start by resizing the page). Include the event name, date, time, venue and how to register.`, ur: `${b.name} "${event}" ${day} ko ${time} baje, ${venue}, ${b.city} mein kar raha hai. Offer: ${ev.offer}. Registration ${b.handle} se. A4 poster banayein (pehle page resize karein). Event ka naam, tareekh, waqt, jagah aur registration ka tareeqa shamil karein.` },
      tasks: [sizeTask("poster-a4"), contentTask([{ label: "event name", any: [event.toLowerCase()] }, { label: "date", any: [day.split(" ")[1] + " " + day.split(" ")[2], `${day.split(" ")[2]} ${day.split(" ")[1]}`, day.toLowerCase()] }, { label: "time", any: [time.toLowerCase(), time.replace(":00", "").toLowerCase()] }, { label: "venue", any: [venue.toLowerCase()] }, { label: "how to register", any: ["register", b.handle.toLowerCase()] }]), ...QUALITY.map((k) => qtask(k, 0, k === "hierarchy" || k === "clutter" ? 2 : 1))],
    };
  },
};

const EVENTS: Record<string, { names: string[]; offer: string }> = {
  filmclub: { names: ["Short Film Festival", "Open Screening Night", "Filmmaking Workshop"], offer: "Free entry for students with ID" },
  codecamp: { names: ["Web Development Open Day", "Intro to Python Class", "Weekend Hackathon"], offer: "Early bird: Rs 5,000 off the full course" },
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** "Saturday 16 January": `days` after today (Pakistan time), with the correct weekday. */
export function futureDay(days: number, now = new Date()): string {
  const pk = new Date(now.getTime() + 5 * 3600_000);
  const d = new Date(Date.UTC(pk.getUTCFullYear(), pk.getUTCMonth(), pk.getUTCDate() + days));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export const D7: DExercise = {
  id: "ds-d7-brand",
  code: "D7",
  level: "intermediate",
  kind: "lesson",
  title: H("Stay on brand", "Brand ke mutabiq rahein"),
  summary: H("Use a client's brand kit to design a WhatsApp/Instagram story that clearly belongs to them.", "Client ki brand kit se WhatsApp/Instagram story banayein jo wazeh tor par unki lage."),
  minutes: 20,
  objectives: [H("Apply brand colours and fonts", "Brand ke rang aur fonts lagayein"), H("Design for a tall story format", "Lambe story format ke liye design")],
  skills: ["brand kit", "consistency", "stories"],
  prereq: ["ds-d5-post"],
  xp: 50,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed);
    const product = b.products[Math.floor(rand(seed, "d7")() * b.products.length)];
    return {
      project: proj(page("ig-story", "#ffffff", [], "Story")),
      business: b.name,
      kit: b,
      brief: { en: `${b.name} wants a story promoting "${product}". Use ONLY the brand kit: colours ${b.colours.join(", ")} and fonts ${b.fonts.map((f) => FONTS[f as keyof typeof FONTS].label.split(" (")[0]).join(" + ")}. Include the brand name, the product and a call to action.`, ur: `${b.name} "${product}" ki story chahta hai. SIRF brand kit use karein: rang ${b.colours.join(", ")} aur fonts ${b.fonts.join(" + ")}. Brand ka naam, product aur call to action shamil karein.` },
      tasks: [brandTask(b), contentTask([{ label: "brand name", any: [b.name.toLowerCase()] }, { label: "the product", any: [product.toLowerCase()] }, ctaItem]), qtask("contrast"), qtask("readable"), qtask("hierarchy"), qtask("inside"), qtask("alignment")],
    };
  },
};

const headlineWords = (max: number): DTask => ({
  id: "short",
  title: H(`Headline of ${max} words or fewer`, `${max} ya kam alfaz ki headline`),
  text: H("Thumbnails are seen tiny: the big text must be short.", "Thumbnails chhote dikhte hain: bara text mukhtasar ho."),
  hints: T3(H("Cut every word that isn't essential.", "Har ghair zaroori lafz kaatein."), H("Move details to the video title, not the thumbnail.", "Tafseel video title mein rakhein, thumbnail par nahi."), H("Strong verbs and numbers work: '3 Chai Hacks'.", "Mazboot alfaz aur numbers kaam karte hain: '3 Chai Hacks'.")),
  points: 2,
  criterion: "hierarchy",
  check: (pr) => {
    const ts = texts(pr.pages[0]);
    if (!ts.length) return no("empty", H("Add a headline.", "Headline lagayein."));
    const big = ts.reduce((a, e) => ((e.size ?? 0) > (a.size ?? 0) ? e : a));
    const n = (big.text ?? "").trim().split(/\s+/).length;
    return n <= max ? ok(H(`${n} words: punchy.`, `${n} alfaz: zordaar.`)) : no("too_much_text", { en: `Your headline has ${n} words. Cut it to ${max} or fewer.`, ur: `Headline mein ${n} alfaz hain. ${max} ya kam karein.` }, max / n);
  },
});

export const D8: DExercise = {
  id: "ds-d8-thumbnail",
  code: "D8",
  level: "advanced",
  kind: "lesson",
  title: H("A thumbnail that gets clicks", "Thumbnail jis par click ho"),
  summary: H("Design a YouTube thumbnail that's readable at tiny size, then explain your choices.", "Aisa YouTube thumbnail jo chhota ho kar bhi parha jaye, phir apne faislay samjhayein."),
  minutes: 25,
  objectives: [H("Design for a small preview size", "Chhote preview ke liye design"), H("Explain design decisions to a client", "Client ko design ke faislay samjhayein")],
  skills: ["thumbnails", "legibility", "design rationale"],
  prereq: ["ds-d6-poster", "ds-d7-brand"],
  xp: 60,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed, ["chai", "codecamp", "tikka", "bytehub"]);
    const topic = { chai: "How we make Karak Chai", codecamp: "Build your first website", tikka: "Secret tikka marinade", bytehub: "Best laptops under 1.5 lakh" }[b.id as "chai"];
    return {
      project: proj(page("yt-thumb", "#ffffff", [], "Thumbnail")),
      business: b.name,
      brief: { en: `${b.name}'s YouTube video is called "${topic}". Design the thumbnail: a short, huge headline (6 words max), strong contrast, the brand name small, and nothing important near the bottom-right (YouTube puts the video length there).`, ur: `${b.name} ki YouTube video ka naam "${topic}" hai. Thumbnail banayein: mukhtasar, bohat bari headline (zyada se zyada 6 alfaz), tez contrast, brand ka naam chhota, aur neeche daayen koi aham cheez nahi (wahan video ki lambai aati hai).` },
      tasks: [headlineWords(6), contentTask([{ label: "brand name", any: [b.name.toLowerCase()] }]), qtask("contrast", 0, 2), qtask("hierarchy", 0, 2), qtask("readable"), qtask("inside"), qtask("clutter"), cornerClear()],
      rationale: { prompt: H("Explain to the client why this thumbnail will get clicks: colours, fonts, hierarchy and what you left out.", "Client ko samjhayein ke yeh thumbnail click kyun layega: rang, fonts, hierarchy aur aap ne kya chhora."), minWords: 40, maxWords: 150, points: 3 },
    };
  },
};

function cornerClear(): DTask {
  return {
    id: "corner",
    title: H("Bottom-right corner clear", "Neeche daayan kona khaali"),
    text: H("YouTube covers the bottom-right with the video length.", "YouTube neeche daayen kone ko video ki lambai se dhak deta hai."),
    hints: T3(H("Think about what YouTube adds on top of your thumbnail.", "Sochein YouTube thumbnail par kya lagata hai."), H("Keep text out of the bottom-right 20% × 15%.", "Text ko neeche daayen 20% × 15% se bahar rakhein."), H("Move small text to the top-left or bottom-left.", "Chhota text upar baayen ya neeche baayen le jayein.")),
    points: 1,
    criterion: "layout",
    check: (pr) => {
      const p = pr.pages[0];
      const hit = texts(p).find((e) => {
        const b = bounds(e);
        return b.x2 > p.w * 0.8 && b.y2 > p.h * 0.85;
      });
      return hit ? no("margin", H("Some text sits where YouTube shows the video length. Move it.", "Kuch text wahan hai jahan YouTube video ki lambai dikhata hai. Ise hatayein.")) : ok(H("Corner is clear.", "Kona khaali hai."));
    },
  };
}

/** Same fonts, palette overlap and headline position across all pages. */
export function consistencyTask(points = 3): DTask {
  return {
    id: "consistent",
    title: H("Consistent across pages", "Har page par yaksaan"),
    text: H("Same fonts and colours, and the headline in the same place on every page.", "Har page par wahi fonts aur rang, aur headline ek hi jagah."),
    hints: T3(H("A carousel should look like one design, not three.", "Carousel ek design lage, teen nahi."), H("Duplicate your first page and change only the words.", "Pehla page duplicate karein aur sirf alfaz badlein."), H("Headlines within about 5% of the same height on each page.", "Har page par headline taqreeban 5% ke andar ek hi oonchai par.")),
    points,
    criterion: "brand",
    check: (pr: Project) => {
      const ps = pr.pages;
      if (ps.length < 2) return no("brand", H("Add the other pages first.", "Pehle baqi pages lagayein."));
      const fontSets = ps.map((p) => [...new Set(texts(p).map((e) => e.font))].sort().join(","));
      if (new Set(fontSets).size > 1) return no("brand", H("Pages use different fonts. Use the same pair on every page.", "Pages mukhtalif fonts use karte hain. Har page par wahi jora."), 0.4);
      const head = (p: Page) => {
        const ts = texts(p);
        const big = ts.reduce((a, e) => ((e.size ?? 0) > (a.size ?? 0) ? e : a), ts[0]);
        return big ? bounds(big).y1 / p.h : -1;
      };
      const ys = ps.map(head);
      if (ys.some((y) => y < 0) || Math.max(...ys) - Math.min(...ys) > 0.06) return no("alignment", H("The headline jumps around between pages. Keep it in the same position.", "Headline pages ke darmiyan upar neeche ho rahi hai. Ek hi jagah rakhein."), 0.6);
      const bgs = new Set(ps.map((p) => p.bg));
      if (bgs.size > 2) return no("colours", H("Each page has a different background. Use one (or two alternating).", "Har page ka background alag hai. Ek (ya do baari baari) use karein."), 0.6);
      return ok(H("The pages look like one set.", "Pages ek set lagte hain."));
    },
  };
}

export const D9: DExercise = {
  id: "ds-d9-carousel",
  code: "D9",
  level: "advanced",
  kind: "lesson",
  title: H("A consistent carousel", "Yaksaan carousel"),
  summary: H("Design a 3-slide Instagram carousel: hook, value, call to action, all in one style.", "3 slide ka Instagram carousel: hook, faida, call to action, sab ek style mein."),
  minutes: 35,
  objectives: [H("Keep a design system across pages", "Pages par design system barqarar rakhein"), H("Structure a story: hook, value, action", "Kahani ki tarteeb: hook, faida, action")],
  skills: ["carousel", "design system", "storytelling"],
  prereq: ["ds-d7-brand"],
  xp: 70,
  passMark: 100,
  make(seed) {
    const b = brandFor(seed);
    const blank = (n: number) => page("ig-portrait", "#ffffff", [], `Slide ${n}`);
    return {
      project: proj(blank(1), blank(2), blank(3)),
      business: b.name,
      kit: b,
      brief: { en: `Make a 3-slide carousel for ${b.name} about "${b.products[0]}". Slide 1: a hook question or bold claim. Slide 2: three benefits. Slide 3: offer "${b.offers[0]}" and a call to action. Use the brand kit and keep the same layout on every slide.`, ur: `${b.name} ke liye "${b.products[0]}" par 3 slide carousel. Slide 1: hook sawal ya dalair daawa. Slide 2: teen faiday. Slide 3: offer "${b.offers[0]}" aur call to action. Brand kit use karein aur har slide par wahi layout.` },
      tasks: [
        consistencyTask(),
        brandTask(b, 0, 2),
        contentTask([{ label: "a hook (a question or a bold claim)", any: ["?", "!", "best", "secret", "why", "how", "stop"] }], 0, 1, "hook"),
        contentTask([{ label: "the product", any: [b.products[0].toLowerCase()] }], 1, 1, "value"),
        contentTask([offerItem(b.offers[0]), ctaItem], 2, 2, "action"),
        qtask("contrast", 0, 1, "-1"),
        qtask("contrast", 1, 1, "-2"),
        qtask("contrast", 2, 1, "-3"),
        qtask("readable", 1, 1, "-2"),
        qtask("hierarchy", 0, 1, "-1"),
      ],
      rationale: { prompt: H("How does your carousel keep people swiping, and how did you keep it consistent?", "Aap ka carousel logon ko swipe karne par kaise majboor karta hai, aur aap ne yaksaniyat kaise rakhi?"), minWords: 40, maxWords: 160, points: 3 },
    };
  },
};

const MATCH: Record<keyof typeof FLAWS, Parameters<typeof qtask>[0]> = { contrast: "contrast", small: "readable", edge: "inside", misalign: "alignment", fonts: "fonts", colours: "colours", overlap: "overlap", hierarchy: "hierarchy" };

export const W1: DExercise = {
  id: "ds-w1-wrong",
  code: "Spot it",
  level: "beginner",
  kind: "wrong",
  title: H("What's wrong with this design?", "Is design mein kya ghalat hai?"),
  summary: H("Spot the problems in a real-looking post, then fix them. Every new dataset has different mistakes.", "Asal jaisi post mein masle pehchanein, phir theek karein. Har naye dataset mein mukhtalif ghaltiyan."),
  minutes: 12,
  objectives: [H("Critique a design using clear rules", "Wazeh usoolon se design par tanqeed"), H("Fix the problems you find", "Jo masle milein unhein theek karein")],
  skills: ["critique", "contrast", "alignment", "typography"],
  prereq: [],
  xp: 35,
  passMark: 70,
  make(seed) {
    const b = brandFor(seed);
    const r = rand(seed, "w1");
    const flaws = someFlaws(r, 3);
    return {
      project: proj(flawed(b, flaws, r, b.offers[Math.floor(r() * b.offers.length)])),
      business: b.name,
      brief: { en: `A client sent you this post for ${b.name} and asked "Is it OK to publish?" It has exactly three problems. First tick the problems you can see, then fix them.`, ur: `Client ne ${b.name} ki yeh post bhej kar poocha "Kya publish kar dein?" Is mein bilkul teen masle hain. Pehle jo masle nazar aayen tick karein, phir theek karein.` },
      spot: { question: H("Which problems does this design have? Tick three.", "Is design mein kaun se masle hain? Teen tick karein."), options: (Object.keys(FLAWS) as (keyof typeof FLAWS)[]).map((id) => ({ id, label: FLAWS[id].label })), correct: flaws, points: 3 },
      tasks: flaws.map((f) => qtask(MATCH[f], 0, 2)),
    };
  },
};

export const LESSONS = [W1, D1, D2, D3, D4, D5, D6, D7, D8, D9];
export { textEl };
