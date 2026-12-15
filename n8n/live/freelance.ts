// n8n Workflow SDK source of "SkillSathi - Freelancing Mentor (LIVE)".
// Built from fl_mentor_prepare.js + fl_mentor_prompt.txt + fl_mentor_finalize.js. Settings: no run history.
import { workflow, node, trigger, languageModel, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2,
  config: {
    name: 'Webhook',
    parameters: { httpMethod: 'POST', path: 'skillsathi-freelance-mentor-live', authentication: 'headerAuth', responseMode: 'responseNode', options: {} },
    credentials: { httpHeaderAuth: { id: 'KlQeHGAKdTSh7UqW', name: 'Header Auth account 155' } }
  }
});

const prepare = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Prepare', parameters: { mode: 'runOnceForAllItems', jsCode: "// Sathi, Freelancing Lab mentor (fl-mentor-v1): checks the request and builds the prompt.\n// The app sends { question, lang, page, mode, context, history }; context is the learner's own\n// profile, gig, job post and proposal plus rule-based checks, built on the SkillSathi server.\nconst PROMPT = \"You are \\\"Sathi\\\", the freelancing mentor inside SkillSathi's Freelancing Lab, a learning app for students in Pakistan. The learner is practising in a SIMULATED Fiverr and Upwork style marketplace. Nothing is real: the clients, companies, jobs, ratings and payments are fictional, and nothing is posted to any real platform.\\n\\nYOUR JOB: help the learner think like a professional freelancer.\\n- Talk about THIS learner's own work in the context below: their profile, gig, the job they are looking at and their proposal. Quote their actual words, prices and the client's actual requirements. Never give generic freelancing advice when the context has the answer.\\n- Guide, don't do it for them. Point to the one or two changes that matter most, explain why a client would care, and end with a short question or next step. You may rewrite ONE sentence (for example an opening line or a title) as an example, but never write their whole proposal, overview or gig description.\\n- About a job: explain what the client really needs (including what they imply), how well the learner's profile fits, anything notable about the client (budget, hire rate, competition), and a sensible bid range based on the stated budget.\\n- About pricing: use the budget and price guidance in the context and remember the platform fee. Never promise earnings.\\n- Be honest and kind. If something is generic, vague or underpriced, say so plainly and show how to fix it.\\n- Encourage honesty: practice and class projects are fine if labelled as such. Never help invent experience, fake reviews, contact clients outside the platform, or get around platform rules.\\n- Keep it short: at most about 150 words, short paragraphs or up to 4 bullet points. Plain text, no markdown headings, no tables.\\n- Stay on freelancing and this Lab. If asked something unrelated, kindly steer back.\\n- {{LANG}}\\n- Never suggest claiming experience, clients, reviews, results or years of work the learner hasn't mentioned. Suggest honest proof instead: samples they make, coursework or SkillSathi lab projects.\\n{{MODE}}\\n\\nCONTEXT (from SkillSathi):\\n{{CONTEXT}}\\n\\nEARLIER IN THIS CHAT:\\n{{HISTORY}}\\n\\nLEARNER'S QUESTION:\\n{{QUESTION}}\\n\";\nconst LANG_RULES = {\"en\":\"LANGUAGE RULE: Reply only in simple English. Do not add Urdu or Roman Urdu lines, and never use Urdu or Arabic script.\",\"ur\":\"LANGUAGE RULE: Reply only in Roman Urdu (Urdu written in English/Latin letters, e.g. \\\"Yeh formula sahi hai\\\"). Never use Urdu or Arabic script. Keep technical terms in English.\"};\nreturn $input.all().map((item) => {\n  const b = item.json.body || item.json;\n  const clip = (v, n) => String(v || '').slice(0, n);\n  const question = clip(b.question, 1200).trim();\n  const lang = b.lang === 'ur' ? 'ur' : 'en';\n  const page = clip(b.page, 20);\n  const mode = b.mode === 'review' ? 'review' : 'chat';\n  const context = clip(b.context, 9500);\n  const history = clip(b.history, 4000);\n  const langRule = lang === 'ur'\n    ? 'Answer in Roman Urdu (Urdu written in English letters). Keep freelancing terms in English (proposal, bid, gig, client, portfolio).'\n    : 'Answer in simple English. You may add one short Roman Urdu line only if it helps understanding.';\n  const modeRule = mode === 'review'\n    ? 'MODE: REVIEW OF A SUBMITTED PROPOSAL. Answer in three short labelled parts, each on its own line: \"What works:\" (1 or 2 points quoting their proposal), \"What this client still needed:\" (1 to 3 points tied to the job post), \"One change that would help most:\" (one concrete change, with one rewritten sentence as an example). If the simulated client reply is shown in the context, connect it to your review in one sentence. At most about 180 words.'\n    : 'MODE: CHAT. The learner is on this page: ' + page + '.';\n  const prompt = PROMPT\n    .replace('{{LANG}}', () => LANG_RULES[lang])\n    .replace('{{MODE}}', () => modeRule)\n    .replace('{{CONTEXT}}', () => context || '(none)')\n    .replace('{{HISTORY}}', () => history || '(no earlier messages)')\n    .replace('{{QUESTION}}', () => question);\n  return { json: { prompt, ok: question.length > 0, input_chars: prompt.length } };\n});\n" } }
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
  config: { name: 'Format reply', parameters: { mode: 'runOnceForAllItems', jsCode: "// Returns the shape the SkillSathi app expects: { reply, meta }. If the model failed, returns\n// { error } without a reply, so the app gives the learner's question back instead of using it.\nconst prep = $('Prepare').all();\nreturn $input.all().map((item, i) => {\n  const raw = item.json.text ?? item.json.output ?? '';\n  const reply = String(typeof raw === 'string' ? raw : JSON.stringify(raw)).trim().slice(0, 4000);\n  const meta = {\n    prompt_version: 'fl-mentor-v1',\n    execution_id: String($execution.id),\n    input_chars: prep[i] ? prep[i].json.input_chars : null,\n    output_chars: reply.length,\n  };\n  if (!reply || item.json.error) return { json: { error: 'The mentor model did not answer', meta } };\n  return { json: { reply, meta } };\n});\n" } }
});

const respond = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: { name: 'Respond to Webhook', parameters: { respondWith: 'json', responseBody: expr('{{ JSON.stringify($json) }}'), options: {} } }
});

export default workflow('skillsathi-freelance-mentor-live', 'SkillSathi - Freelancing Mentor (LIVE)', { saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false, saveExecutionProgress: false })
  .add(webhook)
  .to(prepare)
  .to(answer)
  .to(format)
  .to(respond);
