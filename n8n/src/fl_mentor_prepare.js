// Sathi, Freelancing Lab mentor (fl-mentor-v1): checks the request and builds the prompt.
// The app sends { question, lang, page, mode, context, history }; context is the learner's own
// profile, gig, job post and proposal plus rule-based checks, built on the SkillSathi server.
const PROMPT = __PROMPT__;
return $input.all().map((item) => {
  const b = item.json.body || item.json;
  const clip = (v, n) => String(v || '').slice(0, n);
  const question = clip(b.question, 1200).trim();
  const lang = b.lang === 'ur' ? 'ur' : 'en';
  const page = clip(b.page, 20);
  const mode = b.mode === 'review' ? 'review' : 'chat';
  const context = clip(b.context, 9500);
  const history = clip(b.history, 4000);
  const langRule = lang === 'ur'
    ? 'Answer in Roman Urdu (Urdu written in English letters). Keep freelancing terms in English (proposal, bid, gig, client, portfolio).'
    : 'Answer in simple English. You may add one short Roman Urdu line only if it helps understanding.';
  const modeRule = mode === 'review'
    ? 'MODE: REVIEW OF A SUBMITTED PROPOSAL. Answer in three short labelled parts, each on its own line: "What works:" (1 or 2 points quoting their proposal), "What this client still needed:" (1 to 3 points tied to the job post), "One change that would help most:" (one concrete change, with one rewritten sentence as an example). If the simulated client reply is shown in the context, connect it to your review in one sentence. At most about 180 words.'
    : 'MODE: CHAT. The learner is on this page: ' + page + '.';
  const prompt = PROMPT
    .replace('{{LANG}}', () => langRule)
    .replace('{{MODE}}', () => modeRule)
    .replace('{{CONTEXT}}', () => context || '(none)')
    .replace('{{HISTORY}}', () => history || '(no earlier messages)')
    .replace('{{QUESTION}}', () => question);
  return { json: { prompt, ok: question.length > 0, input_chars: prompt.length } };
});
