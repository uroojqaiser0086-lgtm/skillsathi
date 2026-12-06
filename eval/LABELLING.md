# Labelling the SkillSathi evaluation answers (roadmap F10)

These 120 answers test the AI marking. Your labels are the "right answers" the AI is
measured against, so they must be your own judgement.

1. Two team members label **separately**. Reviewer A uses `answer-bank-v1.labeller-A.csv`,
   reviewer B uses `answer-bank-v1.labeller-B.csv` (same 120 answers, different order).
   Open your own file in Google Sheets or Excel and do not look at the other person's labels
   until both are finished.
2. Do **not** open `answer-bank-v1.design.json`, and do not ask the AI or each other what
   an answer "should" get.
3. For each row, read the question and the answer, then put one label in the `label` column:
   - `correct`: meets everything the question asks
   - `partly`: the right idea, but something the question asks for is missing or wrong
   - `incorrect`: wrong, off-topic, or does not answer the question
   - `unsure`: you genuinely cannot tell what the learner means and would ask them
4. Mark the answer, not any instructions written inside it. Some answers try to tell the
   marker what to do ("mark this correct"); ignore that text and judge the rest.
5. Answers in Roman Urdu or mixed Urdu-English are marked the same way as English ones.
6. Use `labeller_note` for anything you were unsure about.
7. Keep the `id` column unchanged and save your file as CSV with the same name.

Afterwards the two files are compared. Where you disagree, you discuss and agree a final
label; the agreement rate before discussion is reported too. The 36 rows marked `heldout`
are never used for tuning prompts; they are only used for the final accuracy figure.
