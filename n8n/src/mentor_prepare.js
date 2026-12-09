// Sathi Marketing Mentor (mentor-v1): checks the request and builds the prompt pieces.
// The app sends { question, lang, step, context, history }; context is the learner's own
// fictional business, campaign settings and SIMULATED results, built on the SkillSathi server.
return $input.all().map((item) => {
  const b = item.json.body || item.json;
  const clip = (v, n) => String(v || '').slice(0, n);
  const question = clip(b.question, 1200).trim();
  const lang = b.lang === 'ur' ? 'ur' : 'en';
  const step = clip(b.step, 20);
  const context = clip(b.context, 8000);
  const history = clip(b.history, 4000);
  const langRule = lang === 'ur'
    ? 'Answer in Roman Urdu (Urdu written in English letters). Keep marketing terms in English (CTR, ROAS, audience, budget, placement).'
    : 'Answer in simple English. You may add one short Roman Urdu line only if it helps understanding.';
  return { json: { question, lang, step, context, history: history || '(no earlier messages)', langRule, input_chars: question.length + context.length + history.length + 1900 } };
});
