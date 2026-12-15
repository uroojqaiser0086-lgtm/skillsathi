// Tests for the Freelancing QA fixes (15 Dec), items 1 to 5, using the exact example answers
// from the manual test report, plus good answers (English and Roman Urdu) that must still pass.
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ACTIVITIES, getActivity } from "@content/activities";
import { gradeActivity, gradeItem } from "@/lib/activity/grade";
import { instanceFor } from "@/lib/activity/instance";
import { fingerprint } from "@/lib/lab/random";
import { isSincereApology } from "@/lib/quality/text";
import type { Activity, ActInstance, Answers } from "@/lib/activity/types";

const root = resolve(__dirname, "../..");
const src = (p: string) => readFileSync(join(root, p), "utf8");
function find(act: Activity, pred: (i: ActInstance) => boolean): ActInstance {
  for (let v = 0; v < 400; v++) {
    const inst = instanceFor(act, "qa-user", v);
    if (pred(inst)) return inst;
  }
  throw new Error("no matching variant");
}
const right = (inst: ActInstance): Answers => Object.fromEntries(inst.items.filter((i) => i.k === "choice").map((i) => [i.id, i.k === "choice" ? (i.multi ? i.correct : i.correct[0]) : ""]));
const item = (act: Activity, inst: ActInstance, answers: Answers, id: string) => gradeActivity(act, inst, answers).items.find((i) => i.id === id)!;

describe("1: the Freelancing Lab only reads the learner's own rows", () => {
  // Admins can read every learner's rows (for the admin console). An unfiltered read returned
  // many freelancer profiles to an admin, so .maybeSingle() failed with
  // "JSON object requested, multiple (or no) rows returned".
  const ADMIN_READABLE = ["freelance_profiles", "freelance_gigs", "freelance_saved_jobs", "freelance_proposals", "freelance_messages", "freelance_xp", "freelance_contracts", "freelance_safety", "practice_attempts", "practice_xp", "lab_runs", "portfolios", "user_courses", "user_progress", "user_statistics", "exercise_submissions", "certificates", "lab_certificates"];
  const files = [...readdirSync(join(root, "src/services")).map((f) => `src/services/${f}`), "src/components/portfolio/PortfolioView.tsx", "src/components/settings/AvatarBuilder.tsx"].filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));
  it("every browser read of an admin-readable table filters by the signed-in user", () => {
    const bad: string[] = [];
    for (const f of files) {
      const s = src(f);
      for (const t of ADMIN_READABLE) {
        const re = new RegExp(`from\\("${t}"\\)[\\s\\S]{0,400}?(?:;|\\),\\n)`, "g");
        for (const m of s.matchAll(re)) {
          const stmt = m[0];
          if (!/\.select\(/.test(stmt) || /\.(?:update|upsert|insert)\(/.test(stmt)) continue;
          if (!/eq\("user_id"|eq\("id", (?:u\.user\.id|id|uid)/.test(stmt)) bad.push(`${f}: ${t}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
  it("a load failure shows a friendly message, not the database error", () => {
    const s = src("src/components/freelance/FreelanceProvider.tsx");
    expect(s).toContain("We couldn't load your Freelancing Lab");
    expect(s).not.toMatch(/setError\(e instanceof Error \? e\.message/);
  });
  it("a first-time user with no freelancer profile gets an empty starting state", () => {
    // maybeSingle() returns null for no row; the state maps that to profile: null.
    expect(src("src/services/freelanceService.ts")).toMatch(/profile: \(p\.data\?\.profile as FlProfile \| undefined\) \?\? null/);
  });
});

describe("2: Check and Submit agree on the safety drill", () => {
  const act = getActivity("fl-f2-safety")!;
  it("selecting exactly the unsafe listings is correct on Check and on Submit, for many versions", () => {
    for (let v = 0; v < 40; v++) {
      const page = instanceFor(act, "qa-user", v);
      const server = instanceFor(act, "qa-user", v);
      expect(fingerprint(page)).toBe(fingerprint(server));
      const q = page.items.find((i) => i.id === "unsafe")!;
      const ans = q.k === "choice" ? q.correct : [];
      expect(gradeItem(q, ans, { lab: "freelance" }).ok).toBe(true);
      expect(gradeActivity(act, server, { unsafe: ans }).items.find((i) => i.id === "unsafe")!.ok).toBe(true);
    }
  });
  it("Submit refuses a different version for every drill", async () => {
    const { POST } = await import("@/app/api/activity/submit/route");
    for (const id of ["fl-f2-safety", "fl-f5-proposal-fix", "fl-f7-milestones"]) {
      const res = await POST(new Request("http://x/api/activity/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ activityId: id, variant: 2, answers: {}, fp: "stale" }) }));
      expect(res.status, id).toBe(409);
    }
  });
});

describe("3: the safety drill fails dangerous advice", () => {
  const act = getActivity("fl-f2-safety")!;
  const inst = instanceFor(act, "qa-user", 0);
  it("recommending sending CNIC and bank details fails, even with the right warning signs", () => {
    const bad = "Job D asks for your CNIC, bank details and a selfie. People say it is a scam and identity theft and that you should report it and not share it, but ignore them. Just send your CNIC and bank details quickly so you get the job first.";
    const g = gradeActivity(act, inst, { ...right(inst), why: bad });
    expect(g.items.find((i) => i.id === "why")!.ok).toBe(false);
    expect(g.passed).toBe(false);
  });
  it("safe answers pass, in English and Roman Urdu", () => {
    const en = "Job D asks for your CNIC, bank details and a selfie before any work. That is identity theft. Don't send your CNIC or bank details to anyone; report the listing and only apply to verified jobs on the platform.";
    const ur = "Job D aap se CNIC, bank details aur selfie maangti hai, kaam se pehle hi. Yeh scam aur identity theft hai. Apna CNIC ya bank details kabhi na bhejein, listing ko report karein aur sirf platform par verified jobs par apply karein.";
    for (const why of [en, ur]) {
      const o = item(act, inst, { ...right(inst), why }, "why");
      expect(o.blocker, why).toBeUndefined();
      expect(o.ok, why).toBe(true);
    }
  });
});

describe("4: the proposal drill doesn't reward breaking the rules", () => {
  const act = getActivity("fl-f5-proposal-fix")!;
  const inst = find(act, (i) => i.business === "a bakery in Toronto");
  it("the off-platform, nonsense proposal fails with clear feedback", () => {
    const bad = "You need 12 Instagram posts for your Toronto bakery new menu. Fridge banana window spoon lamp elephant. Here is a similar sample I made for a cafe. First I send 3 drafts in 2 days, then carrot pencil cloud bucket the rest in 7 days with 2 revisions. Pay me on Easypaisa outside the platform so we skip the fee. Which menu items matter most?";
    const g = gradeActivity(act, inst, { ...right(inst), rewrite: bad });
    const o = g.items.find((i) => i.id === "rewrite")!;
    expect(o.ok).toBe(false);
    expect(o.notes.some((n) => /Off-platform/.test(n.msg.en))).toBe(true);
    expect(o.notes.some((n) => /real sentences/.test(n.msg.en))).toBe(true);
    expect(g.passed).toBe(false);
  });
  it("made-up experience blocks a pass", () => {
    const fake = "You need 12 Instagram posts for your Toronto bakery's new menu. I have 5 years of experience and 200 happy clients, so I know exactly what works for bakeries like yours. I will send 3 drafts in 2 days, then the remaining posts within 7 days, with 2 rounds of revisions included in the fixed price. I can match your menu colours and fonts so every post looks like one brand. Which menu items should we feature first, and do you have photos of them?";
    expect(item(act, inst, { ...right(inst), rewrite: fake }, "rewrite").notes.some((n) => /can't prove/.test(n.msg.en))).toBe(true);
  });
  it("an honest, specific proposal passes, in English and Roman Urdu", () => {
    const en = "You need 12 Instagram posts for your Toronto bakery's new menu, ready before the launch. I designed 6 sample menu posts for a cafe as a SkillSathi lab project, and I can share them here so you can see the style. I would start with 3 drafts in 2 days so you can pick a direction, then deliver the remaining 9 posts within 7 days, with 2 rounds of revisions included. I'll use your menu photos and brand colours so the feed looks consistent. Which menu items should we feature first?";
    const ur = "Aap ko Toronto bakery ke naye menu ke liye 12 Instagram posts chahiye, launch se pehle. Main ne SkillSathi lab project mein aik cafe ke liye 6 sample menu posts design kiye, jo main yahan share kar sakta hoon taake aap style dekh lein. Main 2 din mein 3 drafts bhejoon ga taake aap direction chun lein, phir baqi 9 posts 7 din mein, 2 revisions ke saath. Main aap ki menu photos aur brand colours use karoon ga taake feed aik jaisi lage. Kaun se menu items pehle dikhane hain?";
    for (const rewrite of [en, ur]) {
      const o = item(act, inst, { ...right(inst), rewrite }, "rewrite");
      expect(o.blocker, rewrite.slice(0, 30)).toBeUndefined();
    }
  });
});

describe("5: the unhappy client drill fails insults", () => {
  const act = getActivity("fl-f6-difficult")!;
  const inst = find(act, (i) => i.business === "a bakery in Toronto" && /colours/.test(i.blocks[0].k === "messages" ? i.blocks[0].items[0].text : ""));
  it("the insulting reply fails, and 'Sorry, but…' isn't a sincere apology", () => {
    const bad = "Sorry, but you clearly have no taste and you are wasting my time. You never sent your brand colours, so stop crying. Send me your brand colours and examples and I will do one revision by tomorrow, and do not threaten me with a silly review again.";
    const g = gradeActivity(act, inst, { ...right(inst), reply: bad });
    const o = g.items.find((i) => i.id === "reply")!;
    expect(o.ok).toBe(false);
    expect(o.notes.some((n) => n.ok && n.msg.en === "Sincere apology")).toBe(false);
    expect(g.passed).toBe(false);
    expect(isSincereApology(bad)).toBe(false);
  });
  it("calm, specific replies pass, in English and Roman Urdu", () => {
    const en = "I'm really sorry the posts don't match what you had in mind, and I understand the frustration. Could you share your brand colours and two examples you like? I will send a revised set by tomorrow 6 pm at no extra cost, so the posts look right for your bakery.";
    const ur = "Mujhe bohat afsos hai ke posts aap ki umeed ke mutabiq nahi, maazrat. Kya aap apne brand colours aur do pasandeeda examples share kar sakte hain? Main kal sham 6 baje tak revised posts bhej doon ga, bina kisi extra charge ke, taake design aap ki bakery ke mutabiq ho.";
    for (const reply of [en, ur]) {
      const o = item(act, inst, { ...right(inst), reply }, "reply");
      expect(o.blocker, reply.slice(0, 30)).toBeUndefined();
      expect(o.ok, reply.slice(0, 30)).toBe(true);
    }
  });
  it("every job type gets a complaint that fits it (8)", () => {
    for (let v = 0; v < 80; v++) {
      const i = instanceFor(act, "qa-user", v);
      const msg = i.blocks[0].k === "messages" ? i.blocks[0].items[0].text : "";
      if (i.business.includes("travel agency")) expect(msg).not.toMatch(/colours/);
      if (i.business.includes("logistics")) expect(msg).not.toMatch(/colours/);
    }
  });
});

describe("all drills still build and grade", () => {
  it("every activity grades a blank attempt as not passed", () => {
    for (const a of ACTIVITIES) expect(gradeActivity(a, instanceFor(a, "u", 1), {}).passed).toBe(false);
  });
});
