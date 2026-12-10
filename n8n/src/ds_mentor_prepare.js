// Sathi, Design Studio mentor (ds-mentor-v1): checks the request and builds the prompt.
// The app sends { question, lang, mode, context, history, image }; image is a small JPEG data URL
// of the learner's page, or "" when SkillSathi sends only the text description.
const PROMPT = __PROMPT__;
const BLANK = __BLANK__;
return $input.all().map((item) => {
  const b = item.json.body || item.json;
  const clip = (v, n) => String(v || '').slice(0, n);
  const question = clip(b.question, 1200).trim();
  const lang = b.lang === 'ur' ? 'ur' : 'en';
  const mode = b.mode === 'review' ? 'review' : b.mode === 'hint' ? 'hint' : 'chat';
  const context = clip(b.context, 10000);
  const history = clip(b.history, 4000);
  const img = typeof b.image === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.image) && b.image.length <= 220000 ? b.image : '';
  const seeing = img
    ? 'An image of the learner\'s page is attached, plus a precise description in the context. Use both.'
    : 'Only a precise text description of the page (positions, sizes, fonts, colours, contrast). The attached image is a blank placeholder: ignore it and never claim to see the design.';
  const langRule = lang === 'ur'
    ? 'Answer in Roman Urdu (Urdu written in English letters). Keep design terms in English (contrast, font, hierarchy, alignment).'
    : 'Answer in simple English. You may add one short Roman Urdu line only if it helps understanding.';
  const modeRule = mode === 'review'
    ? 'MODE: REVIEW OF THE DESIGN RATIONALE. Judge the learner\'s explanation against the actual design. Three short labelled lines: "Strong:", "Doesn\'t match the design or missing:", "One improvement:". Do not reward length. At most about 160 words.'
    : mode === 'hint'
      ? 'MODE: HINT. The learner is stuck on the current task. Explain what is wrong and the next step only.'
      : 'MODE: CHAT.';
  const prompt = PROMPT
    .replace('{{SEEING}}', () => seeing)
    .replace('{{LANG}}', () => langRule)
    .replace('{{MODE}}', () => modeRule)
    .replace('{{CONTEXT}}', () => context || '(none)')
    .replace('{{HISTORY}}', () => history || '(no earlier messages)')
    .replace('{{QUESTION}}', () => question);
  return { json: { prompt, image: img || BLANK, has_image: !!img, ok: question.length > 0, input_chars: prompt.length } };
});
