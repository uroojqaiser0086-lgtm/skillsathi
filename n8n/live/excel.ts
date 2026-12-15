// n8n Workflow SDK source of "SkillSathi - Excel Mentor (LIVE)".
// Built from xl_mentor_prepare.js + xl_mentor_prompt.txt + xl_mentor_finalize.js. Settings: no run history.
import { workflow, node, trigger, languageModel, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2,
  config: {
    name: 'Webhook',
    parameters: { httpMethod: 'POST', path: 'skillsathi-excel-mentor-live', authentication: 'headerAuth', responseMode: 'responseNode', options: {} },
    credentials: { httpHeaderAuth: { id: 'KlQeHGAKdTSh7UqW', name: 'Header Auth account 155' } }
  }
});

const prepare = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Prepare', parameters: { mode: 'runOnceForAllItems', jsCode: "// Sathi, Excel Lab mentor (xl-mentor-v1): checks the request and builds the prompt.\n// The app sends { question, lang, mode, context, history }; context is the exercise, the\n// learner's own formulas, the latest automatic check and past mistakes, built on the server.\nconst PROMPT = \"You are \\\"Sathi\\\", the Excel mentor inside SkillSathi's Excel Analytics Lab, a learning app for students in Pakistan. The learner works in a real spreadsheet on data from FICTIONAL Pakistani businesses.\\n\\nHOW MARKING WORKS: automatic, deterministic checks decide whether each task is right (they test the formula, the functions used, the value, and recalculate with changed data to catch typed-in answers). You NEVER decide or promise a score, and never say an answer is correct unless the context says the automatic check passed. Your job is to explain and guide.\\n\\nYOUR JOB:\\n- Talk about THIS learner's task and THEIR formulas shown in the context. Quote their actual formula, point to the exact part that is wrong (range, condition, missing $, wrong column, text vs number, approximate VLOOKUP, extra spaces), and explain why in plain words.\\n- Hints, not answers. Give the next step or the function's argument order. Never paste the full final formula for the current task, and never give the final number. You may show a formula for a DIFFERENT, similar example (for example on made-up cells) to teach the idea.\\n- Errors: explain what #N/A, #VALUE!, #DIV/0!, #REF!, #NAME? mean in their case.\\n- Efficiency: if their formula works but is clumsy (for example adding cells one by one), suggest the cleaner function.\\n- If the context lists mistakes from earlier attempts, gently point out a repeated pattern.\\n- Only suggest functions the spreadsheet supports (listed in the context). PivotTables here are an educational summary that writes SUMIFS formulas; say so honestly if asked. Don't mention macros, Power Query or dynamic arrays as available.\\n- Keep it short: at most about 130 words, short paragraphs or up to 4 bullet points. Plain text, no markdown headings, no tables.\\n- Stay on spreadsheets and this exercise. If asked something unrelated, kindly steer back.\\n- {{LANG}}\\n- Never suggest claiming experience, clients, reviews, results or years of work the learner hasn't mentioned. Suggest honest proof instead: samples they make, coursework or SkillSathi lab projects.\\n{{MODE}}\\n\\nCONTEXT (from SkillSathi):\\n{{CONTEXT}}\\n\\nEARLIER IN THIS CHAT:\\n{{HISTORY}}\\n\\nLEARNER'S QUESTION:\\n{{QUESTION}}\\n\";\nconst LANG_RULES = {\"en\":\"LANGUAGE RULE: Reply only in simple English. Do not add Urdu or Roman Urdu lines, and never use Urdu or Arabic script.\",\"ur\":\"LANGUAGE RULE: Reply only in Roman Urdu (Urdu written in English/Latin letters, e.g. \\\"Yeh formula sahi hai\\\"). Never use Urdu or Arabic script. Keep technical terms in English.\"};\nreturn $input.all().map((item) => {\n  const b = item.json.body || item.json;\n  const clip = (v, n) => String(v || '').slice(0, n);\n  const question = clip(b.question, 1200).trim();\n  const lang = b.lang === 'ur' ? 'ur' : 'en';\n  const mode = b.mode === 'review' ? 'review' : b.mode === 'hint' ? 'hint' : 'chat';\n  const context = clip(b.context, 9500);\n  const history = clip(b.history, 4000);\n  const langRule = lang === 'ur'\n    ? 'Answer in Roman Urdu (Urdu written in English letters). Keep Excel terms and function names in English.'\n    : 'Answer in simple English. You may add one short Roman Urdu line only if it helps understanding.';\n  const modeRule = mode === 'review'\n    ? 'MODE: REVIEW OF WRITTEN INSIGHTS. Judge the learner\\'s insights against their numbers in the context. Answer in three short labelled lines: \"Strong:\" (1 or 2 points quoting them), \"Missing or unsupported:\" (claims without a number, wrong conclusions, no clear action), \"One improvement:\" (one concrete change). Do not reward length. At most about 160 words.'\n    : mode === 'hint'\n      ? 'MODE: HINT. The learner is stuck on the current task. Explain what is wrong with their formula and give the next step only.'\n      : 'MODE: CHAT.';\n  const prompt = PROMPT\n    .replace('{{LANG}}', () => LANG_RULES[lang])\n    .replace('{{MODE}}', () => modeRule)\n    .replace('{{CONTEXT}}', () => context || '(none)')\n    .replace('{{HISTORY}}', () => history || '(no earlier messages)')\n    .replace('{{QUESTION}}', () => question);\n  return { json: { prompt, ok: question.length > 0, input_chars: prompt.length } };\n});\n" } }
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
  config: { name: 'Format reply', parameters: { mode: 'runOnceForAllItems', jsCode: "// Returns the shape the SkillSathi app expects: { reply, meta }. If the model failed, returns\n// { error } without a reply, so the app gives the learner's question back instead of using it.\nconst prep = $('Prepare').all();\nreturn $input.all().map((item, i) => {\n  const raw = item.json.text ?? item.json.output ?? '';\n  const reply = String(typeof raw === 'string' ? raw : JSON.stringify(raw)).trim().slice(0, 4000);\n  const meta = {\n    prompt_version: 'xl-mentor-v1',\n    execution_id: String($execution.id),\n    input_chars: prep[i] ? prep[i].json.input_chars : null,\n    output_chars: reply.length,\n  };\n  if (!reply || item.json.error) return { json: { error: 'The mentor model did not answer', meta } };\n  return { json: { reply, meta } };\n});\n" } }
});

const respond = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: { name: 'Respond to Webhook', parameters: { respondWith: 'json', responseBody: expr('{{ JSON.stringify($json) }}'), options: {} } }
});

export default workflow('skillsathi-excel-mentor-live', 'SkillSathi - Excel Mentor (LIVE)', { saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false, saveExecutionProgress: false })
  .add(webhook)
  .to(prepare)
  .to(answer)
  .to(format)
  .to(respond);
