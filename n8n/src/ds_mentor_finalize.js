// Returns the shape the SkillSathi app expects: { reply, meta }. If the model failed, returns
// { error } without a reply, so the app gives the learner's question back instead of using it.
const prep = $('Prepare').all();
return $input.all().map((item, i) => {
  const raw = item.json.text ?? item.json.output ?? '';
  const reply = String(typeof raw === 'string' ? raw : JSON.stringify(raw)).trim().slice(0, 4000);
  const meta = {
    prompt_version: 'ds-mentor-v1',
    execution_id: String($execution.id),
    input_chars: prep[i] ? prep[i].json.input_chars : null,
    output_chars: reply.length,
  };
  if (!reply || item.json.error) return { json: { error: 'The mentor model did not answer', meta } };
  return { json: { reply, meta } };
});
