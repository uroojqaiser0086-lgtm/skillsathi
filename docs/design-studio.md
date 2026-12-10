# Design Studio (Canva-style practice)

Route `/design-lab` (own workspace). Linked from the home page and the Canva for Small Business
course. Staging only until approved. SkillSathi's own editor: no Canva code, branding or API.

- **Model** `src/lib/design/model.ts`: pages of elements (text, rect, ellipse, triangle, line,
  graphic, image). Sanitised on the server and for drafts.
- **Checks** `src/lib/design/checks.ts`: WCAG contrast sampled across each text box against
  what's really behind it, readable size, safe margins, alignment, hierarchy, font and colour
  count, overlaps, clutter, required content, brand kit. Text on photos is reported honestly.
- **Content** `content/design-lab/`: brands and brand kits, D1–D9, What's Wrong (W1), challenges
  A–E, capstone, daily brief (seeded by the Pakistan date).
- **Server** `POST /api/design/submit` re-checks and stores (`practice_attempts`, lab `canva`);
  XP once per exercise, daily brief once per day. `POST /api/design/mentor` calls n8n
  *Design Mentor (STAGING)*. A small JPEG of the page is sent only when `DESIGN_MENTOR_VISION=1`
  (set after a test showed the model reads images); otherwise Sathi gets a description and says so.
- **Export**: PNG per page and a multi-page PDF, drawn on canvas with the loaded fonts.

Not supported: real Canva templates, stock photo search, background removal, animation, video.
Uploaded photos (max 3, resized in the browser) are kept in the draft but not sent to the server.
