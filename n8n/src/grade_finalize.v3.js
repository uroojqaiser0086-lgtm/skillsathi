// Combines the AI verdict with the rule checks and returns the shape the app expects.
const RANK = { incorrect: 0, partly: 1, correct: 2 };
const VERDICTS = ['correct', 'partly', 'incorrect', 'unsure'];
const preps = $('Prepare').all();
return $input.all().map((item, i) => {
  const r = preps[i].json.rules;
  if (r.gate) return { json: { verdict: 'unsure', conf: 0.4, shown: [], fix: [], follow: r.follow } };
  const out = item.json.output;
  const pairs = (a) => (Array.isArray(a) ? a.filter((p) => Array.isArray(p) && p.length === 2 && p[0]) : []);
  if (!out || !VERDICTS.includes(out.verdict)) {
    if (r.force) return { json: { verdict: r.force, conf: 0.9, shown: r.shown, fix: r.fix, follow: null } };
    return { json: { error: 'The AI reply was not in the expected format' } };
  }
  const res = { verdict: out.verdict, conf: typeof out.conf === 'number' ? out.conf : 0.7, shown: pairs(out.shown), fix: pairs(out.fix), follow: Array.isArray(out.follow) ? out.follow : null };
  const ruleWins = (v) => {
    res.verdict = v;
    res.shown = [...r.shown, ...res.shown].slice(0, 4);
    res.fix = [...r.fix, ...res.fix].slice(0, 4);
  };
  if (res.verdict !== 'unsure') {
    if (r.force && res.verdict !== r.force) ruleWins(r.force);
    else if (r.cap && RANK[res.verdict] > RANK[r.cap]) ruleWins(r.cap);
    res.follow = null;
  } else if (!res.follow) {
    res.follow = ['Can you explain your answer a little more?', 'Kya aap apna jawab thora aur samjha sakte hain?'];
  }
  return { json: res };
});
