import { describe, expect, it } from "vitest";
import { courseContext, feelingsReply, matchPraise, sathiRules, skillFromPath, taskFromPath } from "@/lib/sathi/scope";

describe("Sathi knows the course and its limits", () => {
  it("finds the course from the page", () => {
    expect(skillFromPath("/marketing-studio/mk-m3-calendar")).toBe("social");
    expect(skillFromPath("/learn/excel-for-work/learn/x")).toBe("excel");
    expect(skillFromPath("/design-lab/studio")).toBe("design");
    expect(skillFromPath("/freelance/jobs")).toBe("free");
    expect(skillFromPath("/dashboard")).toBeNull();
    expect(taskFromPath("/marketing-studio/mk-m3-calendar")).toContain("calendar");
    expect(courseContext("social")).toContain("managing social media");
  });
  it("answers emotional messages kindly without counselling, and leaves course questions alone", () => {
    expect(feelingsReply("I feel worthless because I haven't found a job", "en")).toContain("someone you trust");
    expect(feelingsReply("main bohat udaas hoon", "ur")).toContain("bharosa");
    expect(feelingsReply("i want to die", "en")).toContain("1122");
    for (const q of ["Why is my formula useless here?", "My client feels sad about the design", "How do I reply to an angry customer?", "Is this post hopeless or can I fix it?", "I feel stuck on SUMIF"]) expect([q, feelingsReply(q, "en")]).toEqual([q, null]);
  });
  it("keeps praise in the chosen language", () => {
    expect(matchPraise("Shabash! Your formula works.", "en")).toBe("Well done! Your formula works.");
    expect(matchPraise("Shabaash! Formula sahi hai.", "ur")).toContain("Shabaash");
    expect(sathiRules("en")).toContain("lhr = Lahore");
    expect(sathiRules("en")).toContain("Never write");
  });
});
