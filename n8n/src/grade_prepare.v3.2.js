// Prompt version grade-v3.2 (grade-v3.1 + SUMIF argument order: rubric states it, and a rule
// catches swapped ranges with fixed, correct feedback).
// Picks the rubric for this exercise and runs simple rule checks before the AI marks it.
const RUBRICS = {
  x1: 'Write a formula for C10 that adds all sales. The sheet has Branch in A, Month in B and Sales (PKR) in C, data in rows 2 to 9, and no named ranges. Correct: =SUM(C2:C9); =SUM(C:C) or =C2+C3+...+C9 with every cell are also correct. Partly: the right idea with one slip, such as a missing = sign or a range that misses some rows. Incorrect: wrong column, wrong function or no formula.',
  x2: 'Write a SUMIF formula that totals Lahore sales only. Branch is A2:A9, Sales is C2:C9, no named ranges. Correct: =SUMIF(A2:A9,"Lahore",C2:C9) (SUMIFS with the same parts is fine, case does not matter). Argument order: SUMIF(range to check, condition, range to add), so the Branch range A2:A9 comes first and the Sales range C2:C9 last; SUMIFS puts the range to add first: SUMIFS(C2:C9,A2:A9,"Lahore"). When you describe a mistake, name the learner\'s own ranges exactly as they wrote them. Partly: SUMIF or SUMIFS with one or two parts wrong or missing. Incorrect: a formula with no Lahore condition.',
  x3: 'Write a formula for D2 that shows "Target met" if C2 is 150000 or more, otherwise "Below target". Correct: =IF(C2>=150000,"Target met","Below target"). Partly: IF with one slip, such as > instead of >=, a missing quote or a missing = sign. Incorrect: not an IF formula.',
  s1: 'Rewrite "We want more followers" as a SMART goal for a small clothing shop in Lahore. Check four things: a specific outcome, a number, a deadline, and how they will do it. All four = correct. Two or three = partly. One or none = incorrect.',
  s2: 'Suggest three content pillars for a small clothing brand in Karachi, with one post idea for each. Three different pillars, each with a concrete post idea = correct. Pillars named without post ideas, or fewer than three = partly. General advice with no pillars = incorrect.',
  s3: 'Plan 3 Instagram posts for one week for a small Lahore cafe. Each post needs a day, a time, a post type and an idea. All of these for all three posts = correct. Post types or ideas given but days or times missing = partly. No real plan = incorrect.',
  f1: 'Write a Fiverr gig title and a 2 to 3 sentence description for a gig that designs Instagram posts for small clothing brands in Pakistan. Check four things: a title that starts with "I will" and names the service, a description saying what the buyer gets, delivery time or number of revisions, and a reason to trust the seller (experience, samples or past clients). All four = correct. Two or three = partly. One or none = incorrect.',
  f2: 'Write a short Upwork profile bio (3 to 4 sentences) for a student in Lahore who offers social media management to small businesses. Check four things: who they help and the result, the services they offer, proof (a result, sample or project), and a call to action for the client. All four = correct. Two or three = partly. One or none = incorrect.',
  f3: 'A client posted: "Need someone to design 12 Instagram posts for my Karachi clothing brand this month." Write a short proposal (4 to 6 sentences). Check five things: it opens with the client\'s need (not "Dear Sir, I am an expert"), a plan for how the work will be done, relevant proof or a sample, a timeline or price, and a question or clear next step for the client. Four or five = correct. Two or three = partly. One or none, or a generic copy-paste message = incorrect.',
  c1: 'Write a short design brief for an Instagram post announcing a new Rs 150 chai and paratha breakfast deal at a small cafe in Lahore. Check five things: the goal or target audience, the post size or format, the main headline text, the style or colours, and a call to action. Four or five = correct. Two or three = partly. One or none = incorrect.',
  c2: 'Plan the text for an A4 flyer for a computer course centre in Faisalabad. Check four things: a headline, key details (courses, timings or fees), contact information (phone or address), and a call to action. All four = correct. Two or three = partly. One or none = incorrect.',
  c3: 'Describe a simple brand kit for a home bakery in Islamabad called "Meethi Yaadein". Check four things: two or three brand colours (hex codes are a plus), fonts for headings and body, a logo idea, and at least one rule for using them. All four = correct. Two or three = partly. One or none = incorrect.',
};
const UR = { // Roman Urdu for rule messages
  eq: ['The formula must start with an = sign.', 'Formula = sign se shuru hona chahiye.', 'Start the formula with =.', 'Formula ke shuru mein = lagayein.'],
  lahore: ['The formula has no Lahore condition, so it adds every branch.', 'Formula mein Lahore ki shart nahi, is liye yeh har branch jod deta hai.', 'Use SUMIF with the branch range and "Lahore", e.g. =SUMIF(A2:A9,"Lahore",C2:C9).', 'SUMIF mein branch range aur "Lahore" likhein, jaise =SUMIF(A2:A9,"Lahore",C2:C9).'],
  quotes: ['Lahore must be in double quotes.', 'Lahore double quotes mein hona chahiye.', 'Write "Lahore" with double quotes.', '"Lahore" ko double quotes ke saath likhein.'],
  noif: ['This is not an IF formula, so it cannot show "Target met" or "Below target".', 'Yeh IF formula nahi, is liye "Target met" ya "Below target" nahi dikha sakta.', 'Use =IF(C2>=150000,"Target met","Below target").', '=IF(C2>=150000,"Target met","Below target") use karein.'],
  gte: ['> misses a sale of exactly 150,000; the task says 150,000 or more.', '> theek 150,000 wali sale ko chhor deta hai; sawal 150,000 ya zyada ka hai.', 'Use >= instead of >.', '> ki jagah >= likhein.'],
  texts: ['Both results must be text in double quotes: "Target met" and "Below target".', 'Dono results double quotes mein text hone chahiye: "Target met" aur "Below target".', 'Put both texts in double quotes.', 'Dono texts ko double quotes mein likhein.'],
  number: ['A SMART goal needs a number, for example how many followers.', 'SMART goal mein number chahiye, jaise kitne followers.', 'Add a number, e.g. from 1,200 to 2,000 followers.', 'Number likhein, jaise 1,200 se 2,000 followers.'],
  ideas: ['You named pillars but did not give a post idea for each one.', 'Aap ne pillars likhe lekin har ek ke liye post idea nahi diya.', 'Add one concrete post idea under each pillar.', 'Har pillar ke neeche ek wazeh post idea likhein.'],
  iwill: ['A Fiverr gig title should start with "I will".', 'Fiverr gig ka title "I will" se shuru hona chahiye.', 'Start the title with "I will", e.g. "I will design 10 Instagram posts for your clothing brand".', 'Title "I will" se shuru karein, jaise "I will design 10 Instagram posts for your clothing brand".'],
  brief: ['This is too short to cover everything the task asks for.', 'Yeh jawab sawal ki har cheez cover karne ke liye bohat chhota hai.', 'Add the missing parts listed in the task.', 'Sawal mein di gayi baqi cheezein shamil karein.'],
  swap: ['The ranges are the wrong way round: your formula looks for "Lahore" in the Sales column (C) and adds up the Branch column (A).', 'Ranges ulti hain: aap ka formula "Lahore" ko Sales column (C) mein dhoondta hai aur Branch column (A) ko jodta hai.', 'SUMIF reads (range to check, condition, range to add): =SUMIF(A2:A9,"Lahore",C2:C9).', 'SUMIF ki tarteeb (check karne wali range, shart, jodne wali range) hai: =SUMIF(A2:A9,"Lahore",C2:C9).'],
  daytime: ['Each post needs a day and a time.', 'Har post ke liye din aur waqt chahiye.', 'Add a day and time for each post, e.g. Monday 6 pm.', 'Har post ka din aur waqt likhein, jaise Monday 6 pm.'],
};
return $input.all().map((item) => {
  const body = item.json.body || item.json;
  const id = String(body.lesson_id || '').trim();
  const answer = String(body.answer || '').trim();
  const words = answer.split(/\s+/).filter(Boolean).length;
  const r = { gate: false, follow: null, force: null, cap: null, replace: false, shown: [], fix: [], notes: [], keys: [] };
  const add = (k) => { r.keys.push(k); r.shown.push([UR[k][0], UR[k][1]]); r.fix.push([UR[k][2], UR[k][3]]); r.notes.push(UR[k][0]); };
  const cap = (v) => { if (!r.cap || v === 'incorrect') r.cap = v; };
  if (!RUBRICS[id] || !answer) {
    r.gate = true;
    r.keys.push(RUBRICS[id] ? 'gate_empty' : 'gate_unknown_exercise');
    r.follow = ['Please write your answer to the question.', 'Meharbani kar ke sawal ka jawab likhein.'];
  } else if (id[0] === 'x') {
    const f = answer.replace(/\s+/g, '').toUpperCase();
    const bare = f.replace(/"[^"]*"/g, '""');
    const bad = [];
    const re = /\$?[A-Z_][A-Z0-9_.$]*(\()?/g;
    let m;
    while ((m = re.exec(bare))) {
      if (m[1]) continue; // a function name
      const t = m[0].replace(/\$/g, '');
      if (/^[A-Z]{1,3}\d*$/.test(t) || t === 'TRUE' || t === 'FALSE') continue; // cell, column or boolean
      if (id === 'x2' && t === 'LAHORE') continue; // the criteria, checked below
      bad.push(t);
    }
    if (bad.length) {
      r.gate = true;
      r.keys.push('gate_unknown_range');
      const name = bad[0].charAt(0) + bad[0].slice(1).toLowerCase();
      r.follow = [`The sheet has no range called "${name}". Which cells do you mean? Please write it with cell ranges like C2:C9.`, `Sheet mein "${name}" naam ki koi range nahi. Aap kaun se cells keh rahe hain? C2:C9 jaisi cell range ke saath likhein.`];
    } else {
      if (!f.startsWith('=')) { add('eq'); cap('partly'); }
      if (id === 'x2') {
        if (!f.includes('LAHORE')) { add('lahore'); r.force = 'incorrect'; }
        else if (!f.includes('"LAHORE"')) { add('quotes'); cap('partly'); }
        // Swapped ranges: the rule gives the feedback (fixed and correct) instead of the AI.
        const sm = /SUMIF\((.*)\)/.exec(f.replace(/SUMIFS\(/, 'SUMIFS_('));
        const sms = /SUMIFS_?\((.*)\)/.exec(f);
        const col = (a) => ((/^\$?([A-Z]+)\$?\d*(:\$?([A-Z]+)\$?\d*)?$/.exec(a || '') || [])[1] || '');
        if (sm && !/SUMIFS/.test(f)) {
          const a = sm[1].split(',');
          if (col(a[0]) === 'C' && col(a[2]) === 'A') { add('swap'); r.force = 'incorrect'; r.replace = true; }
        } else if (sms) {
          const a = sms[1].split(',');
          if (col(a[0]) === 'A' && col(a[1]) === 'C') { add('swap'); r.force = 'incorrect'; r.replace = true; }
        }
      }
      if (id === 'x3') {
        if (!f.includes('IF(')) { add('noif'); r.force = 'incorrect'; }
        else {
          if (/>150000/.test(f) && !/>=150000/.test(f)) { add('gte'); cap('partly'); }
          if (!f.includes('"TARGETMET"') || !f.includes('"BELOWTARGET"')) { add('texts'); cap('partly'); }
        }
      }
    }
  } else {
    if (words < 5) {
      r.gate = true;
      r.keys.push('gate_too_short');
      r.follow = ['That is too short for me to mark. Can you write your full answer in a sentence or two?', 'Yeh jawab mark karne ke liye bohat chhota hai. Kya aap poora jawab ek do jumlon mein likh sakte hain?'];
    } else {
      if (id === 's1' && !/\d/.test(answer)) { add('number'); cap('partly'); }
      if (id === 's2' && words < 15) { add('ideas'); cap('partly'); }
      if (id === 's3') {
        const times = (answer.match(/\b\d{1,2}(:\d{2})?\s*(am|pm)\b|\b\d{1,2}:\d{2}\b/gi) || []).length;
        const days = (answer.match(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/gi) || []).length;
        if (times < 3 || days < 3) { add('daytime'); cap('partly'); }
      }
      if (id === 'f1' && !/\bi will\b/i.test(answer)) { add('iwill'); cap('partly'); }
      const minWords = { f2: 25, f3: 30, c1: 15, c2: 15, c3: 15 }[id];
      if (minWords && words < minWords) { add('brief'); cap('partly'); }
    }
  }
  return { json: { id, answer, rubric: RUBRICS[id] || '', notes: r.notes.length ? r.notes.join(' ') : 'none', rules: r } };
});
