// Combines the AI verdict with the rule checks and returns the shape the app expects.
// grade-v3.1: also returns `meta` with grading evidence (prompt version, rules that fired,
// whether a rule forced or capped the verdict, n8n execution id, prompt/reply size).
// grade-v3.2: a rule can set `replace` (e.g. swapped SUMIF ranges), so its fixed, checked
// feedback is shown instead of the AI's wording. Verdict logic is otherwise unchanged.
const PROMPT_VERSION = 'grade-v3.2';
const MODEL = 'qwen36-35b-a3b';
// Fixed prompt text (1,140 chars) + structured-output format instructions (about 600 chars).
const PROMPT_FIXED_CHARS = 1740;
const RANK = { incorrect: 0, partly: 1, correct: 2 };
const VERDICTS = ['correct', 'partly', 'incorrect', 'unsure'];
const preps = $('Prepare').all();
return $input.all().map((item, i) => {
  const p = preps[i].json;
  const r = p.rules;
  const out = item.json.output;
  const meta = {
    prompt_version: PROMPT_VERSION,
    model: MODEL,
    rules: Array.isArray(r.keys) ? r.keys : [],
    gate: !!r.gate,
    forced: false,
    capped: false,
    ai_verdict: out && VERDICTS.includes(out.verdict) ? out.verdict : null,
    execution_id: String($execution.id),
    input_chars: PROMPT_FIXED_CHARS + String(p.id || '').length + String(p.rubric || '').length + String(p.answer || '').length + String(p.notes || '').length,
    output_chars: out ? JSON.stringify(out).length : 0,
  };
  if (r.gate) return { json: { verdict: 'unsure', conf: 0.4, shown: [], fix: [], follow: r.follow, meta } };
  const pairs = (a) => (Array.isArray(a) ? a.filter((p) => Array.isArray(p) && p.length === 2 && p[0]) : []);
  if (!out || !VERDICTS.includes(out.verdict)) {
    if (r.force) return { json: { verdict: r.force, conf: 0.9, shown: r.shown, fix: r.fix, follow: null, meta: { ...meta, forced: true } } };
    return { json: { error: 'The AI reply was not in the expected format', meta } };
  }
  const res = { verdict: out.verdict, conf: typeof out.conf === 'number' ? out.conf : 0.7, shown: pairs(out.shown), fix: pairs(out.fix), follow: Array.isArray(out.follow) ? out.follow : null };
  const ruleWins = (v) => {
    res.verdict = v;
    res.shown = [...r.shown, ...res.shown].slice(0, 4);
    res.fix = [...r.fix, ...res.fix].slice(0, 4);
  };
  if (r.replace && r.force) {
    // the rule's own feedback only: the AI's description of this mistake can be wrong
    meta.forced = res.verdict !== r.force;
    res.verdict = r.force;
    res.shown = r.shown.slice(0, 4);
    res.fix = r.fix.slice(0, 4);
    res.follow = null;
  } else if (res.verdict !== 'unsure') {
    if (r.force && res.verdict !== r.force) { ruleWins(r.force); meta.forced = true; }
    else if (r.cap && RANK[res.verdict] > RANK[r.cap]) { ruleWins(r.cap); meta.capped = true; }
    res.follow = null;
  } else if (!res.follow) {
    res.follow = ['Can you explain your answer a little more?', 'Kya aap apna jawab thora aur samjha sakte hain?'];
  }
  res.meta = meta;
  return { json: res };
});
