# Reading Time Study

A small browser-based reading study that randomizes the order of five passages and five fonts, times each passage, and submits one completed participant record to Supabase.

## Configure Supabase

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. In `app.js`, replace `SUPABASE_URL` and `SUPABASE_ANON_KEY` with your project's URL and public anon/publishable key. Never use a service-role or secret key in client-side code.
4. Replace the five clearly marked sample passages in `app.js` with your approved study passages. Keep the IDs stable and use the exact same passage text for every participant.
5. Serve the site over HTTPS (for example, with GitHub Pages). Opening `index.html` directly may not work consistently with browser security settings.

## Data collected

One row is inserted after the participant completes all five passages. It includes a randomly generated participant ID, age, native language, dyslexia and corrective-lens responses, detected device type, viewport width, randomized font and passage orders, each displayed passage ID/font, and elapsed seconds. The passage slot fields are ordered by presentation order; `passage_order` and the `passageN_id` columns let you recover which passage each time belongs to. `submitted_at` is set by the database.

The timer starts immediately before the passage is revealed and stops when the participant clicks **Finish reading**. No passage results are submitted if the participant leaves before completing all five.

## Privacy and research approvals

The table is configured for anonymous inserts only; participants cannot query existing rows through the public client. The anon key is expected to be visible in a static site, so use Supabase Row Level Security and do not add public read policies. Review your institution's requirements for informed consent, data retention, and participants under 18 before collecting real data. Dyslexia information may be sensitive; limit access to the project and collect only what your approved protocol requires.

The passages currently in the source are illustrative samples, not validated stimuli. Replace them before running the study.
