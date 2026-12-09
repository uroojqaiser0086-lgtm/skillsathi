/**
 * MOCK n8n marking webhook. FOR LOCAL TESTING ONLY. This is not the real n8n
 * workflow and is not AI: it uses the rule-based demo evaluator and returns the
 * result in the n8n contract shape, so the /api/grade route can be tested
 * without a real n8n URL.
 *
 *   MOCK_N8N_KEY=test-key PORT=5679 npx tsx scripts/mock-n8n.ts
 *   then run the app with N8N_GRADE_URL=http://localhost:5679/webhook/grade N8N_API_KEY=test-key
 *
 * Special answers to simulate failures:
 *   contains "__timeout__"   -> waits 60 s (longer than the 45 s timeout)
 *   contains "__badshape__"  -> returns JSON in the wrong shape
 *   contains "__500__"       -> returns HTTP 500
 *   contains "__notjson__"   -> returns plain text
 *   contains "__unsure__"    -> returns verdict "unsure" with a follow-up
 *   contains "__legacy__"    -> returns the old response shape (no `meta`, grade-v3)
 *   contains "__badmeta__"   -> valid marking with a malformed `meta` object
 *   contains "__slow__"      -> answers normally after MOCK_SLOW_MS (default 1500 ms)
 * Otherwise the response includes `meta` like the grade-v3.1 workflow.
 * GET /__hits returns how many marking requests were received.
 *
 * POST /webhook/mentor is a mock Sathi Marketing Mentor: it echoes the step and the first
 * line of the context. Questions containing "__500__" or "__badshape__" simulate failures.
 *
 * Tests can also start it in-process: startMockN8n({ port, key }).
 */
import { createServer, type Server } from "node:http";
import { evaluateDemo } from "../src/lib/server/demoEvaluator";
import { COURSES } from "../content/index";

let hits = 0;

function find(slug: string) {
  for (const c of COURSES) for (const m of c.modules) for (const l of m.lessons) for (const e of l.exercises) if (e.slug === slug) return e;
  return null;
}

export function startMockN8n(opts: { port: number; key: string; timeoutWaitMs?: number; slowMs?: number }): Promise<Server> {
  const KEY = opts.key;
  const TIMEOUT_WAIT = opts.timeoutWaitMs ?? 60_000;
  const SLOW = opts.slowMs ?? Number(process.env.MOCK_SLOW_MS ?? 1500);
  let execution = 1000;
  const server = createServer((req, res) => {
  if (req.method === "GET" && req.url === "/__hits") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ hits }));
  }
  if (req.method === "POST" && req.url === "/webhook/mentor") {
    if (req.headers["x-api-key"] !== KEY) {
      res.writeHead(401, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ message: "Authorization data is wrong!" }));
    }
    let mraw = "";
    req.on("data", (c) => (mraw += c));
    req.on("end", () => {
      const b = JSON.parse(mraw || "{}") as { question?: string; step?: string; context?: string; lang?: string };
      if (b.question?.includes("__500__")) {
        res.writeHead(500);
        return res.end("boom");
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      if (b.question?.includes("__badshape__")) return res.end(JSON.stringify({ text: "wrong" }));
      const first = (b.context ?? "").split("\n")[1] ?? "";
      return res.end(JSON.stringify({ reply: `[mock mentor] step=${b.step} lang=${b.lang} business=${first.split(":")[0]}`, meta: { prompt_version: "mentor-mock", execution_id: String(++execution), input_chars: (b.context ?? "").length, output_chars: 60 } }));
    });
    return;
  }
  if (req.method === "POST" && req.url === "/webhook/freelance-mentor") {
    // Mock Sathi (Freelancing Lab): echoes page, mode and which context blocks it received,
    // so tests can check the app sends the learner's own profile, job and proposal.
    if (req.headers["x-api-key"] !== KEY) {
      res.writeHead(401, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ message: "Authorization data is wrong!" }));
    }
    let fraw = "";
    req.on("data", (c) => (fraw += c));
    req.on("end", () => {
      const b = JSON.parse(fraw || "{}") as { question?: string; page?: string; mode?: string; context?: string; lang?: string };
      if (b.question?.includes("__500__")) {
        res.writeHead(500);
        return res.end("boom");
      }
      const ctx = b.context ?? "";
      const title = /^Title: (.*)$/m.exec(ctx)?.[1] ?? "-";
      const job = /JOB POST \(fictional client, simulated\): "([^"]+)"/.exec(ctx)?.[1] ?? "-";
      const blocks = ["LEARNER'S PROFILE", "GIG BEING EDITED", "JOB POST", "PROPOSAL DRAFT", "SUBMITTED PROPOSAL"].filter((k) => ctx.includes(k)).join(",");
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ reply: `[mock sathi] page=${b.page} mode=${b.mode} lang=${b.lang} title=${title} job=${job} blocks=${blocks}`, meta: { prompt_version: "fl-mentor-mock", execution_id: String(++execution), input_chars: ctx.length, output_chars: 80 } }));
    });
    return;
  }
  if (req.method !== "POST" || req.url !== "/webhook/grade") {
    res.writeHead(404);
    return res.end();
  }
  if (req.headers["x-api-key"] !== KEY) {
    res.writeHead(401, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ message: "Authorization data is wrong!" }));
  }
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", async () => {
    hits++;
    let body: { lesson_id?: string; answer?: string };
    try {
      body = JSON.parse(raw);
    } catch {
      res.writeHead(400);
      return res.end("bad json");
    }
    const answer = body.answer ?? "";
    if (answer.includes("__leaky__")) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      return res.end(`crash: header x-api-key=${KEY} user ali.khan@example.com token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnop key sb_secret_abcdefghij123456`);
    }
    if (answer.includes("__timeout__")) await new Promise((r) => setTimeout(r, TIMEOUT_WAIT));
    if (answer.includes("__slow__")) await new Promise((r) => setTimeout(r, SLOW));
    if (answer.includes("__500__")) {
      res.writeHead(500);
      return res.end("Workflow error");
    }
    if (answer.includes("__notjson__")) {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end("Workflow was started");
    }
    if (answer.includes("__badshape__")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ result: "good job", score: 9 }));
    }
    const ex = find(body.lesson_id ?? "");
    if (!ex) {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ verdict: "unsure", conf: 0.1, shown: [], fix: [], follow: ["Unknown lesson id.", "Lesson id maloom nahi."] }));
    }
    const r = answer.includes("__unsure__")
      ? { verdict: "unsure", confidence: 0.3, shown: [], fix: [], follow: { en: "Can you explain your answer a little more?", ur: "Kya aap apna jawab thora aur samjha sakte hain?" } }
      : evaluateDemo(ex, answer);
    const pair = (b: { en: string; ur: string }) => [b.en, b.ur];
    const out: Record<string, unknown> = {
      verdict: r.verdict,
      conf: r.confidence,
      shown: r.shown.map(pair),
      fix: r.fix.map(pair),
      follow: r.follow ? pair(r.follow) : null,
      model: "mock-rule-based",
    };
    if (answer.includes("__legacy__")) out.tokens = 0;
    else if (answer.includes("__badmeta__")) out.meta = { prompt_version: 42, rules: "not-a-list", input_chars: -5, execution_id: { x: 1 } };
    else
      out.meta = {
        prompt_version: "mock-v3.1",
        model: "mock-rule-based",
        rules: r.verdict === "correct" ? [] : ["mock_rule"],
        gate: r.verdict === "unsure",
        forced: false,
        capped: r.verdict === "partly",
        ai_verdict: r.verdict,
        execution_id: String(++execution),
        input_chars: 2000 + answer.length,
        output_chars: 300,
      };
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(out));
  });
  });
  return new Promise((ok) => server.listen(opts.port, "127.0.0.1", () => ok(server)));
}

export const mockHits = () => hits;

if (require.main === module) {
  const PORT = Number(process.env.PORT ?? 5679);
  startMockN8n({ port: PORT, key: process.env.MOCK_N8N_KEY ?? "test-key" }).then(() =>
    console.log(`MOCK n8n (not AI) listening on http://localhost:${PORT}/webhook/grade`),
  );
}
