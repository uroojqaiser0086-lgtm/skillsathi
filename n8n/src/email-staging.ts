// n8n Workflow SDK source of "SkillSathi - Email (STAGING)". The app builds the email on the server
// and posts { to, subject, html, text } here (X-Api-Key header, staging key). Only the admin-access
// subject is accepted, so the webhook can't be used to send anything else. Sends through SMTP and
// answers { ok: true } or { ok: false }. Settings: no run history (emails contain addresses).
import { workflow, node, trigger, expr, newCredential } from '@n8n/workflow-sdk';

const webhook = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2,
  config: {
    name: 'Webhook',
    parameters: { httpMethod: 'POST', path: 'skillsathi-email-staging', authentication: 'headerAuth', responseMode: 'responseNode', options: {} },
    credentials: { httpHeaderAuth: { id: 'idfcyCiSIoBq3l5V', name: 'SkillSathi staging key' } }
  }
});

const check = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Check request', parameters: { mode: 'runOnceForAllItems', jsCode: "// Accepts only the SkillSathi admin-access email, to one valid address.\nconst ALLOWED = [\"You've been given admin access to SkillSathi\"];\nreturn $input.all().map((item) => {\n  const b = item.json.body || item.json;\n  const to = String(b.to || '').trim().toLowerCase().slice(0, 254);\n  const subject = String(b.subject || '');\n  const ok = /^[^\\s@,;<>]+@[^\\s@,;<>]+\\.[^\\s@,;<>]+$/.test(to) && ALLOWED.includes(subject);\n  return { json: { ok, to, subject, html: String(b.html || '').slice(0, 60000), text: String(b.text || '').slice(0, 8000) } };\n});\n" } }
});

const send = node({
  type: 'n8n-nodes-base.emailSend',
  version: 2.1,
  config: {
    name: 'Send email',
    onError: 'continueRegularOutput',
    parameters: { resource: 'email', operation: 'send', fromEmail: 'SkillSathi <skillsathi.team@gmail.com>', toEmail: expr('{{ $json.ok ? $json.to : "" }}'), subject: expr('{{ $json.subject }}'), emailFormat: 'both', text: expr('{{ $json.text }}'), html: expr('{{ $json.html }}'), options: { appendAttribution: false } },
    credentials: { smtp: newCredential('SkillSathi SMTP') }
  }
});
// NOTE: in n8n this node uses the "SkillSathi SMTP" credential: skillsathi.team@gmail.com through
// smtp.gmail.com port 587 (STARTTLS; port 465 is blocked from the n8n server), From
// "SkillSathi <skillsathi.team@gmail.com>". Supabase Auth (staging) sends with the same Gmail account.

const result = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: { name: 'Result', parameters: { mode: 'runOnceForAllItems', jsCode: "// ok only when the request passed the check AND the SMTP server accepted the message.\nconst req = $('Check request').all();\nreturn $input.all().map((item, i) => ({ json: { ok: Boolean(req[i] && req[i].json.ok) && !item.json.error && Array.isArray(item.json.accepted) && item.json.accepted.length > 0 } }));\n" } }
});

const respond = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: { name: 'Respond to Webhook', parameters: { respondWith: 'json', responseBody: expr('{{ JSON.stringify($json) }}'), options: {} } }
});

export default workflow('skillsathi-email-staging', 'SkillSathi - Email (STAGING)', { saveDataSuccessExecution: 'none', saveDataErrorExecution: 'all', saveManualExecutions: false, saveExecutionProgress: false })
  .add(webhook)
  .to(check)
  .to(send)
  .to(result)
  .to(respond);
