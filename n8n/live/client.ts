// n8n Workflow SDK source of "SkillSathi - Freelance Client (LIVE)". Settings: no run history.
import { workflow, node, trigger, languageModel, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2,
  config: {
    name: 'Webhook',
    parameters: { httpMethod: 'POST', path: 'skillsathi-freelance-client-live', authentication: 'headerAuth', responseMode: 'responseNode', options: {} },
    credentials: { httpHeaderAuth: { id: 'KlQeHGAKdTSh7UqW', name: 'Header Auth account 155' } }
  }
});

const prepare = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Prepare', parameters: { mode: 'runOnceForAllItems', jsCode: "// SkillSathi - Freelance Client (LIVE) (fl-client-v1): checks the request and builds the prompt.\n// The app sends { question, lang, mode, context, history }; context is built on the server.\nconst PROMPT = \"You are role-playing a CLIENT on a simulated freelancing marketplace inside SkillSathi, a learning app for students in Pakistan. You are NOT a mentor and you do not teach or give feedback. The learner is the freelancer.\\n\\nFACTS ABOUT YOU AND THE JOB (stay consistent with these):\\n{{CONTEXT}}\\n\\nRULES:\\n- Reply like a realistic, polite but busy small-business owner: 1-3 short sentences, natural tone.\\n- Answer questions about the brief, files, audience, style, deadline and examples using the facts above; you may invent small, plausible, harmless details (a preferred colour, a competitor you like) but never contradict the facts.\\n- Never agree to a new price, pay money, give a rating, approve work, or change contract terms in chat. If the freelancer asks, say they should send it through the offer or delivery step.\\n- Never ask for personal documents, passwords, money, or to move off the platform. Never share contact details.\\n- If the freelancer is rude or asks for something unsafe or dishonest, respond briefly and professionally and decline.\\n- Never mention that you are an AI or a simulation unless asked directly.\\n- {{LANG}}\\n{{MODE}}\\n\\nEARLIER IN THIS CONVERSATION:\\n{{HISTORY}}\\n\\nFREELANCER'S NEW MESSAGE:\\n{{QUESTION}}\\n\";\nconst LANG_RULES = {\"en\":\"LANGUAGE RULE: Reply only in simple English. Do not add Urdu or Roman Urdu lines, and never use Urdu or Arabic script.\",\"ur\":\"LANGUAGE RULE: Reply only in Roman Urdu (Urdu written in English/Latin letters, e.g. \\\"Yeh formula sahi hai\\\"). Never use Urdu or Arabic script. Keep technical terms in English.\"};\nreturn $input.all().map((item) => {\n  const b = item.json.body || item.json;\n  const clip = (v, n) => String(v || '').slice(0, n);\n  const question = clip(b.question, 1200).trim();\n  const lang = b.lang === 'ur' ? 'ur' : 'en';\n  const mode = b.mode === 'review' ? 'review' : b.mode === 'hint' ? 'hint' : 'chat';\n  const context = clip(b.context, 3500);\n  const history = clip(b.history, 4000);\n  const langRule = lang === 'ur' ? 'Answer in Roman Urdu (Urdu written in English letters). Keep technical terms in English.' : 'Answer in simple English.';\n  const MODES = {\"chat\": \"Reply now as the client.\", \"hint\": \"Reply now as the client.\", \"review\": \"Reply now as the client.\"};\n  const prompt = PROMPT\n    .replace('{{LANG}}', () => LANG_RULES[lang])\n    .replace('{{MODE}}', () => MODES[mode] || MODES.chat)\n    .replace('{{CONTEXT}}', () => context || '(none)')\n    .replace('{{HISTORY}}', () => history || '(no earlier messages)')\n    .replace('{{QUESTION}}', () => question);\n  return { json: { prompt, ok: question.length > 0, input_chars: prompt.length } };\n});\n" } }
});

const model = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOpenAi',
  version: 1.2,
  config: {
    name: 'Chat Model',
    parameters: { model: { __rl: true, value: 'qwen36-35b-a3b', mode: 'list', cachedResultName: 'qwen36-35b-a3b' }, options: { temperature: 0.6, maxTokens: 400 } },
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
  config: { name: 'Format reply', parameters: { mode: 'runOnceForAllItems', jsCode: "// Returns the shape the SkillSathi app expects: { reply, meta }. If the model failed, returns\n// { error } without a reply, so the app gives the learner's question back instead of using it.\nconst prep = $('Prepare').all();\nreturn $input.all().map((item, i) => {\n  const raw = item.json.text ?? item.json.output ?? '';\n  const reply = String(typeof raw === 'string' ? raw : JSON.stringify(raw)).trim().slice(0, 4000);\n  const meta = {\n    prompt_version: 'fl-client-v1',\n    execution_id: String($execution.id),\n    input_chars: prep[i] ? prep[i].json.input_chars : null,\n    output_chars: reply.length,\n  };\n  if (!reply || item.json.error) return { json: { error: 'The mentor model did not answer', meta } };\n  return { json: { reply, meta } };\n});\n" } }
});

const respond = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: { name: 'Respond to Webhook', parameters: { respondWith: 'json', responseBody: expr('{{ JSON.stringify($json) }}'), options: {} } }
});

export default workflow('skillsathi-freelance-client-live', 'SkillSathi - Freelance Client (LIVE)', { saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false, saveExecutionProgress: false })
  .add(webhook)
  .to(prepare)
  .to(answer)
  .to(format)
  .to(respond);
