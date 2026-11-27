# PlacementPrep: Campus Placement Prep Platform

React + Express + MongoDB app. Students practise subject quizzes, timed mock tests and 30 coding problems, use AI interview, resume and study-plan tools, check company eligibility, apply, and track progress. Coordinators post companies (one by one or by CSV), see applicants, and send announcements.

## Run locally (PowerShell)
1. `server\.env`: copy `.env.example` to `.env` and fill in `MONGO_URI` and `JWT_SECRET`.
2. Backend: `cd server`, then `npm install`, `npm run seed`, `npm run dev`
3. Frontend: `cd client`, then `npm install`, `npm run dev`
4. Open http://localhost:5173

`npm run seed` creates the admin account and loads the question bank (140 questions, 7 subjects). Re-running it replaces the built-in questions and keeps any the coordinator added.

## Logins
- Students: sign up on the home page, then fill in **Profile** (CGPA, branch, backlogs).
- Coordinator: open **/admin-login** (for example http://localhost:5173/admin-login) with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`. The coordinator can create more coordinator accounts from the Admin page. Change the default password before going live.

## Bulk company upload
Admin page > Download template > fill in Excel > Save As CSV > upload. Use `;` between branches and rounds, dates as YYYY-MM-DD, `maxBacklogs` 0 = none allowed, 99 = any.

## Go live (free tiers; check each site's current limits)
1. Push the project to GitHub.
2. **Render** (backend): New > Web Service > your repo. Root Directory `server`, Build `npm install`, Start `npm start`. Environment: `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Check `https://YOUR-APP.onrender.com/api/health`. Run `npm run seed` once from your laptop (it uses the same Atlas database).
3. **Vercel** (frontend): Add New > Project > your repo. Root Directory `client`. Environment variable `VITE_API_URL` = `https://YOUR-APP.onrender.com/api`. Deploy.
4. In Render add `CLIENT_URL` = your Vercel link, then redeploy.
5. The free Render backend sleeps when unused, so the first load can take about a minute.

## AI features (optional but recommended)
Add ONE key to `server\.env` (and to Render's Environment tab when live): `GEMINI_API_KEY` (free tier at aistudio.google.com) or `ANTHROPIC_API_KEY` (paid credits at console.anthropic.com). Without a key the AI pages show a friendly message and everything else works. Each student gets 40 AI calls per day. If Gemini says the model is not found, set `GEMINI_MODEL` to a current model name from the Google AI Studio model list.

## Coding problems
30 original problems in `server/data/problems.json` (generated with verified expected outputs). Code runs in the student's browser in a Web Worker with a 4 second limit. Solved status is reported by the browser, so treat it as practice, not an exam.

## Where things are
- `server/data/questions.js`: the question bank (edit or add questions here, then re-run the seed)
- `server/routes/companies.js`: eligibility rules, apply, bulk upload, applicants
- `server/routes/quiz.js`: subject quizzes, mock test, reports
- `client/src/pages/`: one file per screen
