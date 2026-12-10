// Sathi, Excel Lab mentor (xl-mentor-v1): checks the request and builds the prompt.
// The app sends { question, lang, mode, context, history }; context is the exercise, the
// learner's own formulas, the latest automatic check and past mistakes, built on the server.
const PROMPT = __PROMPT__;
return $input.all().map((item) => {
  const b = item.json.body || item.json;
  const clip = (v, n) => String(v || '').slice(0, n);
  const question = clip(b.question, 1200).trim();
  const lang = b.lang === 'ur' ? 'ur' : 'en';
  const mode = b.mode === 'review' ? 'review' : b.mode === 'hint' ? 'hint' : 'chat';
  const context = clip(b.context, 9500);
  const history = clip(b.history, 4000);
  const langRule = lang === 'ur'
    ? 'Answer in Roman Urdu (Urdu written in English letters). Keep Excel terms and function names in English.'
    : 'Answer in simple English. You may add one short Roman Urdu line only if it helps understanding.';
  const modeRule = mode === 'review'
    ? 'MODE: REVIEW OF WRITTEN INSIGHTS. Judge the learner\'s insights against their numbers in the context. Answer in three short labelled lines: "Strong:" (1 or 2 points quoting them), "Missing or unsupported:" (claims without a number, wrong conclusions, no clear action), "One improvement:" (one concrete change). Do not reward length. At most about 160 words.'
    : mode === 'hint'
      ? 'MODE: HINT. The learner is stuck on the current task. Explain what is wrong with their formula and give the next step only.'
      : 'MODE: CHAT.';
  const prompt = PROMPT
    .replace('{{LANG}}', () => langRule)
    .replace('{{MODE}}', () => modeRule)
    .replace('{{CONTEXT}}', () => context || '(none)')
    .replace('{{HISTORY}}', () => history || '(no earlier messages)')
    .replace('{{QUESTION}}', () => question);
  return { json: { prompt, ok: question.length > 0, input_chars: prompt.length } };
});
