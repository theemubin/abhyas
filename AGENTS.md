# AGENTS.md

Rules for anyone, person or AI, working in this repo. `CLAUDE.md` imports this file.

## What this is

Abhyas: a free, offline micro-learning app with three sections: **Aptitude** (CAT, UPSC CSAT and placement style), **DSA Concepts** (multiple choice) and **DSA Coding** (write a function, checked against test cases). Each section is a Duolingo-style path of short lessons (5 questions each, `LESSON_SIZE` in `js/engine.js`). Only the current lesson is playable; the next unlocks when it is done. In a lesson, a wrong answer sends the question to the back, so a lesson ends when every question is answered correctly. Finished lessons can be replayed as practice. Rewards: shells (1 per question solved, 5 per lesson), a daily chest on the lesson-complete screen, streak badges at 3, 7, 14, 30, 50, 100 and 365 days, and a level badge for each level. The home screen (Today) shows the streak, the last 7 days and one card per section; a card opens that section's path, and the path is the only place a lesson starts. Back from a lesson goes to the path, back from the path goes to Today. Aptitude has four levels: Foundation, Intermediate, Advanced, Expert. Both DSA sections follow NavGurukul's 45-day DSA Roadmap as 10 phases (names and days in `js/tracks.js`): Programming Fundamentals, Loops & Logic Building, Arrays & Searching, Algorithms & Complexity, Sorting, Linked Lists & Recursion (added to fill the roadmap's Day 30–34 gap), Stack, Queue, Debugging & Error Handling, Placement Preparation. Learners solve at least one question a day to keep their streak, and can solve as many as they like. Teachers create groups and see their learners' progress. Admins bulk upload and export questions.

It is a static web app (PWA) on GitHub Pages. The same app goes to Play as an Android app through a Trusted Web Activity (`store/play-twa.md`).

## Layout

| Path | What |
|---|---|
| `index.html`, `css/style.css` | The page and its look |
| `js/app.js` | Screens and routing (`#/`, `#/path/<track>`, `#/lesson/<track>/<level>-<n>`, `#/q/<track>` = continue, `#/progress`, `#/groups`, `#/teacher/<id>`, `#/admin`, `#/settings`) |
| `js/tracks.js` | The three sections, their levels or phases, names and days |
| `js/engine.js` | Levels, next question, streaks, stats. Pure functions, tested |
| `js/judge.js` | Decides whether a coding test passed (return value, or printed output) |
| `tools/dsa-content.mjs`, `tools/build-dsa.mjs` | Source of the DSA questions, and the build that writes them into `content/questions.csv` (`npm run build:dsa`) |
| `js/content.js`, `js/csv.js` | Question format, CSV parse and export, validation |
| `js/runner.js`, `js/runner-worker.js` | Runs learners' JavaScript against test cases in a Web Worker, with a 3 s limit |
| `js/cloud.js`, `firestore.rules` | Firebase: sign-in, groups, attempts, admin uploads |
| `js/external.js`, `tools/leetcode-proxy-worker.js` | Codeforces and LeetCode lookups for a starting level |
| `js/config.js` | Firebase config and the LeetCode proxy URL. Empty means those features are hidden |
| `content/questions.csv` | Bundled questions |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and install |
| `assets/` | Runtime art and fonts from Ella: `badges/` (streak-3…365, level-1…4, 256 px WebP), `rewards/` (chest, shell), `avatars/`, `fonts/` |
| `design/ella/` | Copy of Ella's `design_src` artwork sources, not served |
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
9. **The look:** Ella's design system. Ella's palette (purple `#9347DD`, orange `#FF7A00`, green `#68B506`, pink `#FF3181`, ink `#262626`, background `#F3F9EB`), Baloo 2 headings, Synonym body (bundled in `assets/fonts/`, no font CDN), our own buttons and cards, no decorative emoji, one main action per screen. Art comes from Ella: `design/ella/` is a full copy of `navgurukul/ella_mobile/design_src` (sources); `assets/` holds the small runtime copies the app uses (streak and level badges, the daily chest, the shell coin, learner avatars). Re-export from `design/ella/` rather than editing `assets/` by hand.
10. **Explanations quote the words they talk about.**
11. **Release notes are written by people** in `store/release-notes.txt`, in plain words for learners. Never mention code, AI or Claude.
12. **Prompt log.** Add each prompt that changed the app to `prompts-for-learning.md`, word for word (or to the private prompts repo if this repo is public).

## Question format

`content/questions.csv`, one row per question:

| Column | Notes |
|---|---|
| `id` | Unique and permanent. Aptitude 1–99…; DSA Concepts 1000 + 100 × phase + n; DSA Coding 2000 + 100 × phase + n (a few older ids, 101–107, 112, 201–207, keep their numbers) |
| `track` | `aptitude`, `dsa` (DSA Concepts, MCQ only) or `code` (DSA Coding, code only) |
| `topic` | Free text, e.g. `Percentages`, `Graphs` |
| `level` | Aptitude 1 to 4; DSA sections the phase, 1 to 10 |
| `type` | `mcq` or `code` |
| `question` | The text. May contain new lines (quote the cell) |
| `options` | MCQ only. Separated by `|` |
| `answer` | MCQ only. A letter: A, B, C… |
| `explanation` | Shown after answering; for code questions, shown as the hint |
| `function_name` | Code only. The function learners must write |
| `starter_code` | Code only |
| `tests` | Code only. JSON list. `{"args": [...], "expected": ...}` checks the return value (compared with `JSON.stringify`); `{"args": [...], "output": "..."}` checks what `console.log` printed, line by line, ignoring spaces at line ends (pattern printing) |

Order inside a level follows `id`. A level is finished when every question in it is solved once, which unlocks the next level. Questions added later to an earlier level are served first.

## Adding DSA questions

Edit `tools/dsa-content.mjs`, add a reference solution for any new coding problem to `tests/reference-solutions.mjs`, then run `npm run build:dsa`. The build runs every "what does this print" snippet and refuses to write the file if the marked answer is wrong, and it fills in each coding test's expected answer from the reference solution. Admins can still upload extra questions as CSV in the app.

## Running locally

```
npm start        # http://localhost:8080
npm test
```
