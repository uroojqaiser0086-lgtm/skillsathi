// n8n Workflow SDK source of "SkillSathi - Activity Mentor (LIVE)". Settings: no run history.
import { workflow, node, trigger, languageModel, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2,
  config: {
    name: 'Webhook',
    parameters: { httpMethod: 'POST', path: 'skillsathi-activity-mentor-live', authentication: 'headerAuth', responseMode: 'responseNode', options: {} },
    credentials: { httpHeaderAuth: { id: 'KlQeHGAKdTSh7UqW', name: 'Header Auth account 155' } }
  }
});

const prepare = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Prepare', parameters: { mode: 'runOnceForAllItems', jsCode: "// SkillSathi - Activity Mentor (LIVE) (act-mentor-v1): checks the request and builds the prompt.\n// The app sends { question, lang, mode, context, history }; context is built on the server.\nconst PROMPT = \"You are \\\"Sathi\\\", the practice mentor inside SkillSathi, a learning app for students in Pakistan. The learner is doing a practice activity (marketing planning, community management, ads analysis, freelancing pricing/safety/client communication, or a cross-course business project) about FICTIONAL Pakistani businesses.\\n\\nHOW MARKING WORKS: explicit, automatic rules decide every score (numbers checked against the correct value, choices against the key, written answers against listed rules with a word range). You NEVER decide or promise a score, and never say an answer is right unless the context says the check passed. Longer answers are never better.\\n\\nYOUR JOB:\\n- Talk about THIS activity and THE LEARNER'S OWN answers shown in the context. Quote their words or numbers and point to the exact gap.\\n- Hints, not answers: for number questions explain the method (which numbers, which formula) but never give the final number; for choice questions explain the idea without naming the correct option; for written answers say which rule is missing and how to fix it, with a short different example if useful.\\n- Ground advice in Pakistan where it helps (prices in Rs, local platforms, Ramadan/Eid timing, WhatsApp, Daraz).\\n- Never encourage real ad spending, real client contact, sharing personal documents, or anything dishonest (fake reviews, fake followers).\\n- Keep it short: at most about 130 words, short paragraphs or up to 4 bullets. Plain text, no headings, no tables.\\n- Stay on the activity. If asked something unrelated, kindly steer back.\\n- {{LANG}}\\n- Never suggest claiming experience, clients, reviews, results or years of work the learner hasn't mentioned. Suggest honest proof instead: samples they make, coursework or SkillSathi lab projects.\\n{{MODE}}\\n\\nCONTEXT (from SkillSathi):\\n{{CONTEXT}}\\n\\nEARLIER IN THIS CHAT:\\n{{HISTORY}}\\n\\nLEARNER'S QUESTION:\\n{{QUESTION}}\\n\";\nconst LANG_RULES = {\"en\":\"LANGUAGE RULE: Reply only in simple English. Do not add Urdu or Roman Urdu lines, and never use Urdu or Arabic script.\",\"ur\":\"LANGUAGE RULE: Reply only in Roman Urdu (Urdu written in English/Latin letters, e.g. \\\"Yeh formula sahi hai\\\"). Never use Urdu or Arabic script. Keep technical terms in English.\"};\nreturn $input.all().map((item) => {\n  const b = item.json.body || item.json;\n  const clip = (v, n) => String(v || '').slice(0, n);\n  const question = clip(b.question, 1200).trim();\n  const lang = b.lang === 'ur' ? 'ur' : 'en';\n  const mode = b.mode === 'review' ? 'review' : b.mode === 'hint' ? 'hint' : 'chat';\n  const context = clip(b.context, 9500);\n  const history = clip(b.history, 4000);\n  const langRule = lang === 'ur' ? 'Answer in Roman Urdu (Urdu written in English letters). Keep technical terms in English.' : 'Answer in simple English.';\n  const MODES = {\"chat\": \"MODE: CHAT.\", \"hint\": \"MODE: HINT. The learner is stuck on the item named in the context. Give the next step only.\", \"review\": \"MODE: REVIEW OF WRITTEN WORK. Answer in three short labelled lines: \\\"Strong:\\\" (1-2 points quoting them), \\\"Missing or weak:\\\" (rules not met, vague claims, no numbers, no action), \\\"One improvement:\\\" (one concrete change). Do not reward length. At most about 160 words.\"};\n  const prompt = PROMPT\n    .replace('{{LANG}}', () => LANG_RULES[lang])\n    .replace('{{MODE}}', () => MODES[mode] || MODES.chat)\n    .replace('{{CONTEXT}}', () => context || '(none)')\n    .replace('{{HISTORY}}', () => history || '(no earlier messages)')\n    .replace('{{QUESTION}}', () => question);\n  return { json: { prompt, ok: question.length > 0, input_chars: prompt.length } };\n});\n" } }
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
    parameters: { promptType: 'define', text: expr('{{ $json.prompt }}') },
    subnodes: { model }
  }
});

const format = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Format reply', parameters: { mode: 'runOnceForAllItems', jsCode: "// Returns the shape the SkillSathi app expects: { reply, meta }. If the model failed, returns\n// { error } without a reply, so the app gives the learner's question back instead of using it.\nconst prep = $('Prepare').all();\nreturn $input.all().map((item, i) => {\n  const raw = item.json.text ?? item.json.output ?? '';\n  const reply = String(typeof raw === 'string' ? raw : JSON.stringify(raw)).trim().slice(0, 4000);\n  const meta = {\n    prompt_version: 'act-mentor-v1',\n    execution_id: String($execution.id),\n    input_chars: prep[i] ? prep[i].json.input_chars : null,\n    output_chars: reply.length,\n  };\n  if (!reply || item.json.error) return { json: { error: 'The mentor model did not answer', meta } };\n  return { json: { reply, meta } };\n});\n" } }
});

const respond = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: { name: 'Respond to Webhook', parameters: { respondWith: 'json', responseBody: expr('{{ JSON.stringify($json) }}'), options: {} } }
});

export default workflow('skillsathi-activity-mentor-live', 'SkillSathi - Activity Mentor (LIVE)', { saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false, saveExecutionProgress: false })
  .add(webhook)
  .to(prepare)
  .to(answer)
  .to(format)
  .to(respond);
