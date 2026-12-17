import { describe, expect, it } from "vitest";
import { isGibberish, isMeaningful } from "@/lib/quality/gibberish";
import { qualityIssues } from "@/lib/quality/text";
import { gradeActivity } from "@/lib/activity/grade";
import { instanceFor } from "@/lib/activity/instance";
import { getActivity } from "@content/activities";
import { insightScore } from "@/lib/excel/exercise";
import { obviouslyInvalid } from "@/lib/server/writtenMarker";
import { vi } from "vitest";
vi.mock("server-only", () => ({}));

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FMT = ["Reel", "Carousel", "Story", "Static post", "Live", "Reel", "Poll story"];
const run = (id: string, item: string, v: unknown) => {
  const act = getActivity(id)!;
  const inst = instanceFor(act, "u1", 0);
  return gradeActivity(act, inst, { [item]: v as string[][] });
};

describe("random letters never pass", () => {
  it("fails the calendar the tester typed, with a clear message", () => {
    const junk = ["hawlkfs", "kjgsz", "amb", "lkdjf", "qwpoe", "zzxk", "mnbv"];
    const g = run("mk-m3-calendar", "week", DAYS.map((d, i) => [d, junk[i], FMT[i], `${junk[i]} ${junk[(i + 1) % 7]} amb kjh fds`, junk[(i + 2) % 7]]));
    expect(g.passed).toBe(false);
    expect(g.percent).toBe(0);
    expect(g.items[0].notes[0].msg.en).toContain("doesn't look like a real");
  });
  it("fails when only the ideas are random", () => {
    const g = run("mk-m3-calendar", "week", DAYS.map((d, i) => [d, ["Tips", "Offers", "Behind the scenes"][i % 3], FMT[i], "kjh dsfl wqe amb", "DM us"]));
    expect(g.passed).toBe(false);
  });
  it("passes a real calendar in English and in Roman Urdu", () => {
    const ideas = ["Show how we pack an order", "Three tips to keep it fresh", "Ayesha shares her first order story", "Answer your top five questions live", "Naye design ki jhalak dikhayein", "Weekend offer for family boxes", "Poll: which flavour should we make next"];
    const pillars = ["Behind the scenes", "Tips", "Customer stories", "FAQ", "Product", "Offer", "Community"];
    const g = run("mk-m3-calendar", "week", DAYS.map((d, i) => [d, pillars[i], FMT[i], ideas[i], ["Save this", "Comment below", "DM us", "Ask a question", "Order on WhatsApp", "Order now", "Vote"][i]]));
    expect(g.items[0].notes.filter((n) => !n.ok)).toEqual([]);
    expect(g.passed).toBe(true);
  });
  it("accepts ordinary English, Roman Urdu and names", () => {
    for (const t of [
      "I would use SUMIF because it adds only the rows where the city is Lahore.",
      "Mujhay lagta hai k customer ko pehly reply krna chahye, phr masla hal karen.",
      "Zainab and Bisma run a small bakery in Gulberg and want more weekend orders.",
      "Walaikum assalam Sana! Maazrat ke order late hua, hum aaj hi bhej rahe hain.",
      "Share more reels next month, stop the old ad and move Rs 5,000 to the winner.",
    ]) expect([t, qualityIssues(t)]).toEqual([t, []]);
  });
  it("catches random letters in every open answer", () => {
    expect(isGibberish("asdf jkl; qwer lkjsdf mnvb")).toBe(true);
    expect(isGibberish("post post post post post post post post post post post post")).toBe(true);
    expect(isMeaningful("hawlkfs kjgsz")).toBe(false);
    expect(insightScore("kjhsdf 45 wqeoi should lkjsdf zxcmn iuwer asdkj", { prompt: { en: "", ur: "" }, mustMention: [], minWords: 3, maxWords: 50, points: 5 }).score).toBe(0);
    expect(obviouslyInvalid("hgfds poiuy lkjh trewq")?.verdict).toBe("incorrect");
  });
});

describe("progress and avatar rules", () => {
  it("counts lessons, practice and labs together and knows started courses are enrolled", async () => {
    const { courseProgress, isEnrolled, topicRows } = await import("@/lib/progress/course");
    const { learnFor } = await import("@content/learn");
    const { CATALOG } = await import("@/lib/portfolio/catalog");
    const course = { slug: "social-media-management", modules: [] } as never;
    const lesson = learnFor("social-media-management")!.modules[0].lessons[0].id;
    const task = CATALOG.find((c) => c.lab === "marketing")!.id;
    const saved = { progress: {}, learnDone: new Set([lesson]), best: { [task]: { id: task, lab: "marketing", best: 90, passed: true, attempts: 1, lastAt: "" } } };
    const cp = courseProgress(course, saved as never);
    expect([cp.learn.done, cp.lab.done, cp.started]).toEqual([1, 1, true]);
    expect(cp.pct).toBeGreaterThan(0);
    expect(topicRows(course, saved as never, [])[0].value).toBeGreaterThan(0);
    expect(isEnrolled("social-media-management", [], cp)).toBe(true);
    expect(isEnrolled("social-media-management", [{ courseSlug: "social-media-management", confidence: "beginner", active: false }], cp)).toBe(false);
  });
  it("never changes gender when an accessory or outfit changes", async () => {
    const { DEFAULT_AVATAR, guessGender, sanitizeAvatar, withGender } = await import("@/components/brand/Avatar");
    const girl = withGender({ ...DEFAULT_AVATAR }, "female");
    expect(sanitizeAvatar({ ...girl, hat: "cap", outfit: "blazer", accessory: "headphones" }).gender).toBe("female");
    const boy = withGender({ ...girl, hair: "hijab", accessory: "earrings", outfit: "hoodie" }, "male");
    expect([boy.gender, boy.hair, boy.accessory, boy.outfit]).toEqual(["male", "short", "none", "hoodie"]);
    expect(guessGender(sanitizeAvatar({ hair: "hijab" }))).toBe("female");
  });
});
