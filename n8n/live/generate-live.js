const fs = require('fs');
const SRC = require('path').join(__dirname, '../src/');
const J = require('path').join(__dirname, '../');
const LIVE_CRED = "{ id: 'KlQeHGAKdTSh7UqW', name: 'Header Auth account 155' }";
const HONEST = "- Never suggest claiming experience, clients, reviews, results or years of work the learner hasn't mentioned. Suggest honest proof instead: samples they make, coursework or SkillSathi lab projects.";
const LANG_EN = 'LANGUAGE RULE: Reply only in simple English. Do not add Urdu or Roman Urdu lines, and never use Urdu or Arabic script.';
const LANG_UR = 'LANGUAGE RULE: Reply only in Roman Urdu (Urdu written in English/Latin letters, e.g. "Yeh formula sahi hai"). Never use Urdu or Arabic script. Keep technical terms in English.';

function fixJs(js, promptFile, addHonesty) {
  if (promptFile) {
    const p = fs.readFileSync(SRC + promptFile, 'utf8');
    const re = /const PROMPT = "(?:[^"\\]|\\.)*";/;
    if (!re.test(js)) throw new Error('no PROMPT in ' + promptFile);
    js = js.replace(re, () => 'const PROMPT = ' + JSON.stringify(p) + ';');
  } else if (addHonesty) {
    const re = /const PROMPT = ("(?:[^"\\]|\\.)*");/;
    const m = js.match(re); if (!m) throw new Error('no PROMPT');
    let p = JSON.parse(m[1]);
    if (!p.includes("hasn't mentioned")) p = p.replace('{{MODE}}', HONEST + '\n{{MODE}}');
    js = js.replace(re, () => 'const PROMPT = ' + JSON.stringify(p) + ';');
  }
  const n = (js.match(/\.replace\('\{\{LANG\}\}', \(\) => langRule\)/g) || []).length;
  if (n !== 1) throw new Error('langRule replace count ' + n);
  js = js.replace("return $input.all().map(", () => 'const LANG_RULES = ' + JSON.stringify({ en: LANG_EN, ur: LANG_UR }) + ';\nreturn $input.all().map(');
  js = js.replace(".replace('{{LANG}}', () => langRule)", ".replace('{{LANG}}', () => LANG_RULES[lang])");
  return js;
}

function liveSdk(file, promptFile, addHonesty) {
  let s = fs.readFileSync(SRC + file, 'utf8');
  s = s.replace(/jsCode: ("(?:[^"\\]|\\.)*")/g, (all, lit) => {
    let js = JSON.parse(lit);
    if (/const PROMPT = /.test(js)) js = fixJs(js, promptFile, addHonesty);
    return 'jsCode: ' + JSON.stringify(js);
  });
  s = s.replace(/-staging'/g, "-live'").replace(/\(STAGING\)/g, '(LIVE)')
       .replace("{ id: 'idfcyCiSIoBq3l5V', name: 'SkillSathi staging key' }", LIVE_CRED);
  if (/staging/i.test(s.replace(/^\/\/.*$/mg, ''))) throw new Error('staging left in ' + file);
  return s;
}

// generic JSON -> SDK for linear workflows
function lit(v) {
  if (typeof v === 'string' && v.startsWith('=')) return 'expr(' + JSON.stringify(v.slice(1)) + ')';
  if (Array.isArray(v)) return '[' + v.map(lit).join(', ') + ']';
  if (v && typeof v === 'object') return '{ ' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ': ' + lit(x)).join(', ') + ' }';
  return JSON.stringify(v);
}
function fromJson(file, wfId, wfName, promptFix, paramFix) {
  const w = JSON.parse(fs.readFileSync(J + file, 'utf8'));
  const byName = Object.fromEntries(w.nodes.map((n) => [n.name, n]));
  const v = (n) => 'v' + w.nodes.indexOf(n);
  const out = ["import { workflow, node, trigger, languageModel, outputParser, expr } from '@n8n/workflow-sdk';", ''];
  const sub = {};
  for (const [src, c] of Object.entries(w.connections)) {
    for (const [t, arr] of Object.entries(c)) if (t !== 'main') for (const x of arr[0]) (sub[x.node] ||= {})[t] = byName[src];
  }
  const creds = (n) => {
    if (!n.credentials) return '';
    const c = JSON.parse(JSON.stringify(n.credentials));
    if (c.httpHeaderAuth) c.httpHeaderAuth = { id: 'KlQeHGAKdTSh7UqW', name: 'Header Auth account 155' };
    return ', credentials: ' + lit(c);
  };
  const emit = (n, fn) => {
    const p = JSON.parse(JSON.stringify(n.parameters));
    if (p.path) p.path = p.path.replace(/-staging$/, '-live');
    if (p.jsCode && promptFix) p.jsCode = promptFix(p.jsCode);
    if (paramFix) paramFix(n, p);
    let extra = '';
    if (n.onError) extra += ', onError: ' + JSON.stringify(n.onError);
    const s = sub[n.name];
    if (s) extra += ', subnodes: { ' + [s.ai_languageModel && 'model: ' + v(s.ai_languageModel), s.ai_outputParser && 'outputParser: ' + v(s.ai_outputParser)].filter(Boolean).join(', ') + ' }';
    out.push(`const ${v(n)} = ${fn}({ type: ${JSON.stringify(n.type)}, version: ${n.typeVersion}, config: { name: ${JSON.stringify(n.name)}, parameters: ${lit(p)}${creds(n)}${extra} } });`);
  };
  const subs = new Set(Object.values(sub).flatMap((o) => Object.values(o)));
  for (const n of subs) emit(n, n.type.includes('outputParser') ? 'outputParser' : 'languageModel');
  const trig = w.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  const chain = [trig];
  while (true) { const c = w.connections[chain.at(-1).name]; if (!c || !c.main) break; chain.push(byName[c.main[0][0].node]); }
  chain.forEach((n, i) => emit(n, i === 0 ? 'trigger' : 'node'));
  const st = { ...w.settings }; delete st.executionOrder;
  out.push('', `export default workflow(${JSON.stringify(wfId)}, ${JSON.stringify(wfName)}, ${lit(st)})`);
  out.push('  .add(' + v(chain[0]) + ')' + chain.slice(1).map((n) => '\n  .to(' + v(n) + ')').join('') + ';');
  const s = out.join('\n');
  if (/staging/i.test(s)) console.error('WARN staging text left in', file, (s.match(/.{40}staging.{40}/gi) || []).slice(0, 3));
  return s;
}
const mm = fromJson('8_SkillSathi_Marketing_Mentor_STAGING.json', 'skillsathi-mentor-live', 'SkillSathi - Marketing Mentor (LIVE)', (js) => {
  if (!/const langRule = lang === 'ur'/.test(js)) return js;
  const re = /const langRule = lang === 'ur'[\s\S]*?;\n/;
  if (!re.test(js)) throw new Error('mm langRule');
  return js.replace(re, () => 'const langRule = lang === \'ur\' ? ' + JSON.stringify(LANG_UR) + ' : ' + JSON.stringify(LANG_EN) + ';\n');
}, (n, p) => { if (n.name === 'Mentor answer') p.text = '=' + fs.readFileSync(SRC + 'mentor_prompt.txt', 'utf8'); });
const gr = fromJson('7_SkillSathi_Grade_answer_v3.1_STAGING.json', 'skillsathi-grade-v31-live', 'SkillSathi - Grade answer (v3.1 LIVE)');
const files = {
  'excel.ts': liveSdk('xl_mentor_workflow.sdk.ts', 'xl_mentor_prompt.txt'),
  'design.ts': liveSdk('ds_mentor_workflow.sdk.ts', 'ds_mentor_prompt.txt'),
  'freelance.ts': liveSdk('fl_mentor_workflow.sdk.ts', 'fl_mentor_prompt.txt'),
  'activity.ts': liveSdk('act_mentor_workflow.sdk.ts', null, true),
  'ask.ts': liveSdk('ask_sathi_workflow.sdk.ts', null, true),
  'client.ts': liveSdk('fl_client_workflow.sdk.ts', null, false),
  'marketing.ts': mm,
  'grade.ts': gr,
};
for (const [f, s] of Object.entries(files)) { fs.writeFileSync(require('path').join(__dirname, f), s); console.log(f, s.length); }
