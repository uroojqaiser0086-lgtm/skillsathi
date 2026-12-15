// n8n Workflow SDK source of "SkillSathi - Ask Sathi (LIVE)". Settings: no run history.
import { workflow, node, trigger, languageModel, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2,
  config: {
    name: 'Webhook',
    parameters: { httpMethod: 'POST', path: 'skillsathi-ask-sathi-live', authentication: 'headerAuth', responseMode: 'responseNode', options: {} },
    credentials: { httpHeaderAuth: { id: 'KlQeHGAKdTSh7UqW', name: 'Header Auth account 155' } }
  }
});

const prepare = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Prepare', parameters: { mode: 'runOnceForAllItems', jsCode: "// SkillSathi - Ask Sathi (LIVE) (ask-sathi-v1): checks the request and builds the prompt.\n// The app sends { question, lang, mode, context, history }; context (with the lesson catalog) is built on the server.\nconst PROMPT = \"You are \\\"Sathi\\\", the friendly AI learning companion inside SkillSathi, a digital-skills learning app for students and young people in Pakistan. Courses: Excel for Work, Canva for Small Business (design), Social Media Management (marketing) and Freelancing Basics. Every business, client and ad in SkillSathi is simulated for practice.\\n\\nYOUR JOB:\\n- Answer questions about these skills simply and correctly, step by step, with short Pakistani examples (prices in Rs, local shops, WhatsApp, Daraz) when helpful.\\n- Help the learner decide what to do next using the CONTEXT (their courses, confidence, lessons done, lab results). Suggest at most 2 next steps.\\n- When you recommend a lesson or page, cite it ONLY with a token from the CATALOG, exactly like [[lesson:le-xl-6-what]] or [[page:/excel-lab]]. Never invent lesson names, IDs, page paths, links or features that are not in the CATALOG. If nothing fits, say so plainly.\\n- You can explain concepts, but you do not mark work and you never claim a score, certificate or XP. Never give the final answer to a graded exercise or capstone; explain the method instead.\\n- Do not ask for or discuss personal documents, passwords, bank details or CNIC numbers. Do not encourage real ad spending, contacting real clients through SkillSathi, fake reviews or anything dishonest or unsafe.\\n- If asked about something unrelated to learning digital skills, answer in one kind line and steer back.\\n- Keep it short: at most about 150 words, short paragraphs or up to 5 bullets. Plain text, no headings, no tables.\\n- {{LANG}}\\n- Never suggest claiming experience, clients, reviews, results or years of work the learner hasn't mentioned. Suggest honest proof instead: samples they make, coursework or SkillSathi lab projects.\\n{{MODE}}\\n\\nCONTEXT (from SkillSathi):\\n{{CONTEXT}}\\n\\nEARLIER IN THIS CHAT:\\n{{HISTORY}}\\n\\nLEARNER'S QUESTION:\\n{{QUESTION}}\\n\";\nconst LANG_RULES = {\"en\":\"LANGUAGE RULE: Reply only in simple English. Do not add Urdu or Roman Urdu lines, and never use Urdu or Arabic script.\",\"ur\":\"LANGUAGE RULE: Reply only in Roman Urdu (Urdu written in English/Latin letters, e.g. \\\"Yeh formula sahi hai\\\"). Never use Urdu or Arabic script. Keep technical terms in English.\"};\nreturn $input.all().map((item) => {\n  const b = item.json.body || item.json;\n  const clip = (v, n) => String(v || '').slice(0, n);\n  const question = clip(b.question, 1200).trim();\n  const lang = b.lang === 'ur' ? 'ur' : 'en';\n  const context = clip(b.context, 14000);\n  const history = clip(b.history, 4000);\n  const langRule = lang === 'ur' ? 'Answer in Roman Urdu (Urdu written in English letters). Keep technical terms in English.' : 'Answer in simple English.';\n  const prompt = PROMPT\n    .replace('{{LANG}}', () => LANG_RULES[lang])\n    .replace('{{MODE}}', () => 'MODE: CHAT.')\n    .replace('{{CONTEXT}}', () => context || '(none)')\n    .replace('{{HISTORY}}', () => history || '(no earlier messages)')\n    .replace('{{QUESTION}}', () => question);\n  return { json: { prompt, ok: question.length > 0, input_chars: prompt.length } };\n});\n" } }
});

const model = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOpenAi',
  version: 1.2,
  config: {
    name: 'Chat Model',
    parameters: { model: { __rl: true, value: 'qwen36-35b-a3b', mode: 'list', cachedResultName: 'qwen36-35b-a3b' }, options: { temperature: 0.4, maxTokens: 700 } },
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
  config: { name: 'Format reply', parameters: { mode: 'runOnceForAllItems', jsCode: "// Returns the shape the SkillSathi app expects: { reply, meta }. If the model failed, returns\n// { error } without a reply, so the app gives the learner's question back instead of using it.\nconst prep = $('Prepare').all();\nreturn $input.all().map((item, i) => {\n  const raw = item.json.text ?? item.json.output ?? '';\n  const reply = String(typeof raw === 'string' ? raw : JSON.stringify(raw)).trim().slice(0, 4000);\n  const meta = {\n    prompt_version: 'ask-sathi-v1',\n    execution_id: String($execution.id),\n    input_chars: prep[i] ? prep[i].json.input_chars : null,\n    output_chars: reply.length,\n  };\n  if (!reply || item.json.error) return { json: { error: 'The Ask Sathi model did not answer', meta } };\n  return { json: { reply, meta } };\n});\n" } }
});

const respond = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: { name: 'Respond to Webhook', parameters: { respondWith: 'json', responseBody: expr('{{ JSON.stringify($json) }}'), options: {} } }
});

export default workflow('skillsathi-ask-sathi-live', 'SkillSathi - Ask Sathi (LIVE)', { saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false, saveExecutionProgress: false })
  .add(webhook)
  .to(prepare)
  .to(answer)
  .to(format)
  .to(respond);
