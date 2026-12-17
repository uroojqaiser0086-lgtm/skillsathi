// n8n Workflow SDK source of "SkillSathi - Written answer marker (STAGING)". Settings: no run history.
import { workflow, node, trigger, languageModel, expr } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2,
  config: {
    name: 'Webhook',
    parameters: { httpMethod: 'POST', path: 'skillsathi-written-staging', authentication: 'headerAuth', responseMode: 'responseNode', options: {} },
    credentials: { httpHeaderAuth: { id: 'idfcyCiSIoBq3l5V', name: 'SkillSathi staging key' } }
  }
});

const prepare = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Prepare', parameters: { mode: 'runOnceForAllItems', jsCode: "// SkillSathi - Written answer marker (wm-v1): checks the request and builds the marking prompt.\n// The app sends { question, model_answer, points: [{ id, label }], answer, lang }.\nconst PROMPT = `You mark ONE short written answer for SkillSathi, a learning app for students in Pakistan.\n\nQUESTION:\n{{QUESTION}}\n\nMODEL ANSWER (what a full answer covers):\n{{MODEL}}\n\nKEY POINTS (each has an id):\n{{POINTS}}\n\nSTUDENT ANSWER:\n\"\"\"{{ANSWER}}\"\"\"\n\nHOW TO MARK\n- Judge MEANING, not exact words. Accept synonyms, paraphrases, examples that clearly show the idea, and Roman Urdu or mixed Urdu/English. \"making the photos and captions\" = creating content; \"chatting with followers\" = engaging; \"checking the results\" = measuring.\n- A point counts only if the student says it as something that IS done / IS true. Negated, mocked or contradicted points do NOT count (\"I never do planning\" = planning not met).\n- Keyword lists with no real meaning, random words, copied question text, or nonsense = points not met.\n- Do not reward length. Do not invent points the student did not make.\n- verdict: \"correct\" if every key point is met; \"partly\" if at least half are met; otherwise \"incorrect\".\n\nReply with ONLY this JSON, nothing else:\n{\"met\": [\"<point id>\", ...], \"missing\": [\"<point id>\", ...], \"verdict\": \"correct|partly|incorrect\", \"note_en\": \"<one short sentence for the student>\", \"note_ur\": \"<the same in Roman Urdu>\"}`;\nreturn $input.all().map((item) => {\n  const b = item.json.body || item.json;\n  const clip = (v, n) => String(v || '').slice(0, n);\n  const points = Array.isArray(b.points) ? b.points.slice(0, 12).map((p) => ({ id: clip(p && p.id, 40), label: clip(p && p.label, 200) })).filter((p) => p.id) : [];\n  const answer = clip(b.answer, 2000).replace(/\"\"\"/g, '\"');\n  const prompt = PROMPT\n    .replace('{{QUESTION}}', () => clip(b.question, 1200))\n    .replace('{{MODEL}}', () => clip(b.model_answer, 1500) || '(not given)')\n    .replace('{{POINTS}}', () => points.map((p) => `- ${p.id}: ${p.label}`).join('\\n'))\n    .replace('{{ANSWER}}', () => answer);\n  return { json: { prompt, ok: points.length > 0 && answer.trim().length > 0, ids: points.map((p) => p.id), input_chars: prompt.length } };\n});\n" } }
});

const model = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOpenAi',
  version: 1.2,
  config: {
    name: 'Chat Model',
    parameters: { model: { __rl: true, value: 'qwen36-35b-a3b', mode: 'list', cachedResultName: 'qwen36-35b-a3b' }, options: { temperature: 0, maxTokens: 400 } },
    credentials: { openAiApi: { id: 'mBhIJwWHEiKsZI3q', name: 'Course model' } }
  }
});

const mark = node({
  type: '@n8n/n8n-nodes-langchain.chainLlm',
  version: 1.5,
  config: {
    name: 'Mark answer',
    onError: 'continueRegularOutput',
    parameters: { promptType: 'define', text: expr('{{ $json.prompt }}') },
    subnodes: { model }
  }
});

const format = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Format reply', parameters: { mode: 'runOnceForAllItems', jsCode: "// Returns { verdict, met, missing, note: { en, ur }, meta } or { error } when the model's reply is unusable.\nconst prep = $('Prepare').all();\nreturn $input.all().map((item, i) => {\n  const ids = prep[i] ? prep[i].json.ids : [];\n  const meta = { prompt_version: 'wm-v1', execution_id: String($execution.id), input_chars: prep[i] ? prep[i].json.input_chars : null };\n  const raw = String(item.json.text ?? item.json.output ?? '');\n  const m = raw.match(/\\{[\\s\\S]*\\}/);\n  let j = null;\n  try { j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }\n  if (!j || item.json.error) return { json: { error: 'The marking model did not answer in the expected format', meta } };\n  const met = (Array.isArray(j.met) ? j.met : []).map(String).filter((x) => ids.includes(x));\n  const missing = ids.filter((x) => !met.includes(x));\n  // the verdict follows the points, never the other way round\n  const verdict = missing.length === 0 ? 'correct' : met.length * 2 >= ids.length ? 'partly' : 'incorrect';\n  const note = { en: String(j.note_en || '').slice(0, 300), ur: String(j.note_ur || '').slice(0, 300) };\n  return { json: { verdict, met, missing, note, meta: { ...meta, output_chars: raw.length, ai_verdict: String(j.verdict || '') } } };\n});\n" } }
});

const respond = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: { name: 'Respond to Webhook', parameters: { respondWith: 'json', responseBody: expr('{{ JSON.stringify($json) }}'), options: {} } }
});

export default workflow('skillsathi-written-staging', 'SkillSathi - Written answer marker (STAGING)', { saveDataSuccessExecution: 'none', saveDataErrorExecution: 'all', saveManualExecutions: false, saveExecutionProgress: false })
  .add(webhook)
  .to(prepare)
  .to(mark)
  .to(format)
  .to(respond);
