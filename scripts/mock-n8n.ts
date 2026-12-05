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
 * GET /__hits returns how many marking requests were received.
 */
import { createServer } from "node:http";
import { evaluateDemo } from "../src/lib/server/demoEvaluator";
import { COURSES } from "../content/index";

const PORT = Number(process.env.PORT ?? 5679);
const KEY = process.env.MOCK_N8N_KEY ?? "test-key";
let hits = 0;

function find(slug: string) {
  for (const c of COURSES) for (const m of c.modules) for (const l of m.lessons) for (const e of l.exercises) if (e.slug === slug) return e;
  return null;
}

createServer((req, res) => {
  if (req.method === "GET" && req.url === "/__hits") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ hits }));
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
    if (answer.includes("__timeout__")) await new Promise((r) => setTimeout(r, 60_000));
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
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        verdict: r.verdict,
        conf: r.confidence,
        shown: r.shown.map(pair),
        fix: r.fix.map(pair),
        follow: r.follow ? pair(r.follow) : null,
        model: "mock-rule-based",
        tokens: 0,
      }),
    );
  });
}).listen(PORT, () => console.log(`MOCK n8n (not AI) listening on http://localhost:${PORT}/webhook/grade`));
