# AGENTS.md

Rules for anyone, person or AI, working in this repo. `CLAUDE.md` imports this file.

## What this is

Abhyas: a free, offline micro-learning app with three sections: **Aptitude** (CAT, UPSC CSAT and placement style), **DSA Concepts** (multiple choice) and **DSA Coding** (write a function, checked against test cases). Each section is a Duolingo-style path of short lessons (5 questions each, `LESSON_SIZE` in `js/engine.js`). Only the current lesson is playable; the next unlocks when it is done. In a lesson, a wrong answer sends the question to the back, so a lesson ends when every question is answered correctly. Finished lessons can be replayed as practice. The home screen shows the streak, the last 7 days and a Continue button per section. Each section has four levels: Foundation, Intermediate, Advanced, Expert. Learners solve at least one question a day to keep their streak, and can solve as many as they like. Teachers create groups and see their learners' progress. Admins bulk upload and export questions.

It is a static web app (PWA) on GitHub Pages. The same app goes to Play as an Android app through a Trusted Web Activity (`store/play-twa.md`).

## Layout

| Path | What |
|---|---|
| `index.html`, `css/style.css` | The page and its look |
| `js/app.js` | Screens and routing (`#/`, `#/path/<track>`, `#/lesson/<track>/<level>-<n>`, `#/q/<track>` = continue, `#/progress`, `#/groups`, `#/teacher/<id>`, `#/admin`, `#/settings`) |
| `js/engine.js` | Levels, next question, streaks, stats. Pure functions, tested |
| `js/content.js`, `js/csv.js` | Question format, CSV parse and export, validation |
| `js/runner.js`, `js/runner-worker.js` | Runs learners' JavaScript against test cases in a Web Worker, with a 3 s limit |
| `js/cloud.js`, `firestore.rules` | Firebase: sign-in, groups, attempts, admin uploads |
| `js/external.js`, `tools/leetcode-proxy-worker.js` | Codeforces and LeetCode lookups for a starting level |
| `js/config.js` | Firebase config and the LeetCode proxy URL. Empty means those features are hidden |
| `content/questions.csv` | Bundled questions |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and install |
| `tests/` | `npm test` |
| `docs/` | Plan and setup |
| `store/` | Play listing, Data safety, release notes, TWA steps |

## Rules

1. **Offline first.** The app must work with no network and no account. Cloud features are optional extras.
2. **No login until it's needed.** Sign-in only for joining or teaching a group, or for admin. Never as a gate to practice.
3. **No personal data beyond what groups need.** Group members share their name, email and attempts with that group's teacher only. Analytics, if added, are anonymous events.
4. **Logic runs on the device.** Choosing the next question, levels and streaks are computed in `js/engine.js`. No server decides what a learner sees.
5. **Question ids never change or get reused.** Progress is saved against them. To retire a question, upload it with a `retired` column set, or remove it from the CSV; never reuse its id.
6. **Every code question needs a reference solution** in `tests/reference-solutions.mjs`. The tests check each test case against it.
7. **Run `npm test` before every push.** CI runs it too and blocks deploys that fail.
8. **Bump `VERSION` in `sw.js`** when you add or rename a shell file, so installed apps pick it up.
9. **The look:** one light theme, Baloo 2 headings, Inter body, our own buttons and cards, no decorative emoji, one main action per screen.
10. **Explanations quote the words they talk about.**
11. **Release notes are written by people** in `store/release-notes.txt`, in plain words for learners. Never mention code, AI or Claude.
12. **Prompt log.** Add each prompt that changed the app to `prompts-for-learning.md`, word for word (or to the private prompts repo if this repo is public).

## Question format

`content/questions.csv`, one row per question:

| Column | Notes |
|---|---|
| `id` | Unique and permanent. Aptitude 1–99…, DSA MCQ 101…, DSA code 201… by convention |
| `track` | `aptitude`, `dsa` (DSA Concepts, MCQ only) or `code` (DSA Coding, code only) |
| `topic` | Free text, e.g. `Percentages`, `Graphs` |
| `level` | 1 to 4 |
| `type` | `mcq` or `code` |
| `question` | The text. May contain new lines (quote the cell) |
| `options` | MCQ only. Separated by `|` |
| `answer` | MCQ only. A letter: A, B, C… |
| `explanation` | Shown after answering; for code questions, shown as the hint |
| `function_name` | Code only. The function learners must write |
| `starter_code` | Code only |
| `tests` | Code only. JSON: `[{"args": [...], "expected": ...}]`, compared with `JSON.stringify` |

Order inside a level follows `id`. A level is finished when every question in it is solved once, which unlocks the next level. Questions added later to an earlier level are served first.

## Running locally

```
npm start        # http://localhost:8080
npm test
```
