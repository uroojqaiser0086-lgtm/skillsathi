import { describe, expect, it } from "vitest";
import { JOBS, isScam } from "@content/freelance";
import { complete, deliver, negotiate, respondRevision, scoreDelivery, startState, submitInterview } from "@/lib/freelance/contract";

const job = JOBS.find((j) => !isScam(j))!;
const good = "For example, last month I built a project for a client in Lahore and delivered 12 posts; engagement rose 30%. My plan: first I'll review your brief, then share a draft on day 2 and revise based on your feedback. I'll message you early if anything changes so the deadline is safe.";

describe("freelance contract flow", () => {
  it("a strong run ends paid with a good rating; fees and PKR add up", () => {
    let st = startState(job, "Hi");
    const answers = Object.fromEntries(st.questions.map((q) => [q.id, `${good} ${q.terms.slice(0, 3).join(" ")} ${job.keywords.slice(0, 2).join(" ")}`]));
    st = submitInterview(st, job, job.budget[1], answers, "seed1");
    expect(st.stage).toBe("negotiation");
    st = negotiate(st, job, { kind: "accept" }).st;
    expect(st.stage).toBe("active");
    const d = scoreDelivery(st, job, "Here is the delivered work, attached as PNG files. To use them, upload to your page. Let me know any changes or feedback.", st.terms!.scope, "ig-chai-grid");
    expect(d.score).toBe(100);
    st = deliver(st, job, d, "seed1");
    expect(st.stage).toBe("revision");
    const right = st.revision!.kind === "in_scope" ? "do_it" : "paid_addon";
    st = respondRevision(st, right, "Thank you! Sure, I'll have it by tomorrow. The extra is outside the scope; I can send a custom offer for $40.").st;
    st = deliver(st, job, d, "seed1");
    expect(st.stage).toBe("completed");
    st = complete(st);
    expect(st.review!.rating).toBeGreaterThanOrEqual(4);
    const e = st.earnings!;
    expect(e.net).toBeCloseTo(e.gross - e.fee, 2);
    expect(e.pkr).toBe(Math.round(e.received * e.rate));
  });
  it("weak, padded answers do not pass the interview", () => {
    let st = startState(job, "Hi");
    const pad = "I am very hardworking and I will do my best always ".repeat(8);
    st = submitInterview(st, job, 0, Object.fromEntries(st.questions.map((q) => [q.id, pad])), "s2");
    expect(st.stage).toBe("declined");
  });
});
