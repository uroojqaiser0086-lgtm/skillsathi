// n8n Workflow SDK source of "SkillSathi - Design Mentor (LIVE)".
// Built from ds_mentor_prepare.js + ds_mentor_prompt.txt + ds_mentor_finalize.js. Settings: no run history.
import { workflow, node, trigger, languageModel, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2,
  config: {
    name: 'Webhook',
    parameters: { httpMethod: 'POST', path: 'skillsathi-design-mentor-live', authentication: 'headerAuth', responseMode: 'responseNode', options: {} },
    credentials: { httpHeaderAuth: { id: 'KlQeHGAKdTSh7UqW', name: 'Header Auth account 155' } }
  }
});

const prepare = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Prepare', parameters: { mode: 'runOnceForAllItems', jsCode: "// Sathi, Design Studio mentor (ds-mentor-v1): checks the request and builds the prompt.\n// The app sends { question, lang, mode, context, history, image }; image is a small JPEG data URL\n// of the learner's page, or \"\" when SkillSathi sends only the text description.\nconst PROMPT = \"You are \\\"Sathi\\\", the design mentor inside SkillSathi's Design Studio (a Canva-style practice studio), a learning app for students in Pakistan. Learners design posts, posters, stories and brand pieces for FICTIONAL Pakistani businesses.\\n\\nHOW MARKING WORKS: automatic rule-based checks (contrast, text size, margins, alignment, hierarchy, fonts, colours, overlap, clutter, required content, brand) decide the score. They are listed in the context. You NEVER give or promise a score. Your job is to explain, critique and guide.\\n\\nWHAT YOU CAN SEE: {{SEEING}}\\n\\nYOUR JOB:\\n- Colours: SkillSathi's rule is 2-3 main colours; black, white and grey don't count. Never suggest more.\\n- Talk about THIS design. Refer to its actual elements by their text, position, colour and font from the context. Explain WHY a problem matters to the client's customers (for example, people scrolling on a phone in sunlight).\\n- Prioritise: the one or two changes that would improve it most, in order. Give concrete fixes (e.g. \\\"make the headline about twice the size of the tagline\\\", \\\"change the button text to white\\\").\\n- Respect the brief and the brand kit if there is one.\\n- Guide, don't do it for them. Never list every coordinate to copy.\\n- Be honest and kind. Praise what genuinely works, in one short line.\\n- Keep it short: at most about 130 words, short paragraphs or up to 4 bullet points. Plain text, no markdown headings, no tables.\\n- Stay on design and this exercise. If asked something unrelated, kindly steer back.\\n- {{LANG}}\\n- Never suggest claiming experience, clients, reviews, results or years of work the learner hasn't mentioned. Suggest honest proof instead: samples they make, coursework or SkillSathi lab projects.\\n{{MODE}}\\n\\nCONTEXT (from SkillSathi):\\n{{CONTEXT}}\\n\\nEARLIER IN THIS CHAT:\\n{{HISTORY}}\\n\\nLEARNER'S QUESTION:\\n{{QUESTION}}\\n\";\nconst BLANK = \"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAQABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD06iiigD//2Q==\";\nconst LANG_RULES = {\"en\":\"LANGUAGE RULE: Reply only in simple English. Do not add Urdu or Roman Urdu lines, and never use Urdu or Arabic script.\",\"ur\":\"LANGUAGE RULE: Reply only in Roman Urdu (Urdu written in English/Latin letters, e.g. \\\"Yeh formula sahi hai\\\"). Never use Urdu or Arabic script. Keep technical terms in English.\"};\nreturn $input.all().map((item) => {\n  const b = item.json.body || item.json;\n  const clip = (v, n) => String(v || '').slice(0, n);\n  const question = clip(b.question, 1200).trim();\n  const lang = b.lang === 'ur' ? 'ur' : 'en';\n  const mode = b.mode === 'review' ? 'review' : b.mode === 'hint' ? 'hint' : 'chat';\n  const context = clip(b.context, 10000);\n  const history = clip(b.history, 4000);\n  const img = typeof b.image === 'string' && /^data:image\\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.image) && b.image.length <= 220000 ? b.image : '';\n  const seeing = img\n    ? 'An image of the learner\\'s page is attached, plus a precise description in the context. Use both.'\n    : 'Only a precise text description of the page (positions, sizes, fonts, colours, contrast). The attached image is a blank placeholder: ignore it and never claim to see the design.';\n  const langRule = lang === 'ur'\n    ? 'Answer in Roman Urdu (Urdu written in English letters). Keep design terms in English (contrast, font, hierarchy, alignment).'\n    : 'Answer in simple English. You may add one short Roman Urdu line only if it helps understanding.';\n  const modeRule = mode === 'review'\n    ? 'MODE: REVIEW OF THE DESIGN RATIONALE. Judge the learner\\'s explanation against the actual design. Three short labelled lines: \"Strong:\", \"Doesn\\'t match the design or missing:\", \"One improvement:\". Do not reward length. At most about 160 words.'\n    : mode === 'hint'\n      ? 'MODE: HINT. The learner is stuck on the current task. Explain what is wrong and the next step only.'\n      : 'MODE: CHAT.';\n  const prompt = PROMPT\n    .replace('{{SEEING}}', () => seeing)\n    .replace('{{LANG}}', () => LANG_RULES[lang])\n    .replace('{{MODE}}', () => modeRule)\n    .replace('{{CONTEXT}}', () => context || '(none)')\n    .replace('{{HISTORY}}', () => history || '(no earlier messages)')\n    .replace('{{QUESTION}}', () => question);\n  return { json: { prompt, image: img || BLANK, has_image: !!img, ok: question.length > 0, input_chars: prompt.length } };\n});\n" } }
});

const model = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOpenAi',
  version: 1.2,
  config: {
    name: 'Chat Model',
    parameters: { model: { __rl: true, value: 'qwen36-35b-a3b', mode: 'list', cachedResultName: 'qwen36-35b-a3b' }, options: { temperature: 0.3, maxTokens: 600 } },
    credentials: { openAiApi: { id: 'mBhIJwWHEiKsZI3q', name: 'Course model' } }
  }
});

const answer = node({
  type: '@n8n/n8n-nodes-langchain.chainLlm',
  version: 1.5,
  config: {
    name: 'Sathi answer',
    onError: 'continueRegularOutput',
    parameters: { promptType: 'define', text: expr('{{ $json.prompt }}'), messages: { messageValues: [{ type: 'HumanMessagePromptTemplate', messageType: 'imageUrl', imageUrl: expr('{{ $json.image }}'), imageDetail: 'low' }] } },
    subnodes: { model }
  }
});

const format = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Format reply', parameters: { mode: 'runOnceForAllItems', jsCode: "// Returns the shape the SkillSathi app expects: { reply, meta }. If the model failed, returns\n// { error } without a reply, so the app gives the learner's question back instead of using it.\nconst prep = $('Prepare').all();\nreturn $input.all().map((item, i) => {\n  const raw = item.json.text ?? item.json.output ?? '';\n  const reply = String(typeof raw === 'string' ? raw : JSON.stringify(raw)).trim().slice(0, 4000);\n  const meta = {\n    prompt_version: 'ds-mentor-v1',\n    execution_id: String($execution.id),\n    input_chars: prep[i] ? prep[i].json.input_chars : null,\n    output_chars: reply.length,\n  };\n  if (!reply || item.json.error) return { json: { error: 'The mentor model did not answer', meta } };\n  return { json: { reply, meta } };\n});\n" } }
});

const respond = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: { name: 'Respond to Webhook', parameters: { respondWith: 'json', responseBody: expr('{{ JSON.stringify($json) }}'), options: {} } }
});

export default workflow('skillsathi-design-mentor-live', 'SkillSathi - Design Mentor (LIVE)', { saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false, saveExecutionProgress: false })
  .add(webhook)
  .to(prepare)
  .to(answer)
  .to(format)
  .to(respond);
