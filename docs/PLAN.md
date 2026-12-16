# Plan: Abhyas

## Who it's for

NavGurukul learners first, then anyone in India preparing for placements, CAT, UPSC CSAT or coding interviews. Most use phones with patchy data; many also have a desktop for coding.

## Platform, and why

A web app (PWA) first, then the same app on Play as a Trusted Web Activity.

- NavGurukul learners get it from a link with no install; the wider audience finds it on Play.
- One codebase, one question bank and one teacher dashboard for both.
- DSA code checking runs in the browser (Web Worker), which works the same on desktop and Android.
- The playbook's default for public phone apps is Kotlin Multiplatform. We chose the web because the first version needs a code runner and a teacher dashboard, both much quicker on the web. If the Android app needs native features later, the engine (`js/engine.js`) is small and easy to port.

## The problem

Practice apps for aptitude and DSA are either paywalled, full of ads, or a huge unordered list. Learners don't know where to start, and teachers can't see who is practising.

## Version 1

**In**

- Three sections: Aptitude (four levels) and DSA Concepts and DSA Coding, which follow NavGurukul's DSA Roadmap as 10 phases over about 45 days, with Linked Lists & Recursion added for the roadmap's Day 30–34 gap. Each is a quest-style path the learner unlocks lesson by lesson.
- Pattern-printing problems are checked by what the code prints; the app shows expected and printed output side by side.
- A micro-learning path: the next question is the first unsolved one at the lowest unlocked level. Finishing a level unlocks the next.
- Daily streak: at least one correct answer a day. A daily goal of three, no daily limit.
- Aptitude as multiple choice, CAT/CSAT/placement style.
- DSA as multiple choice (complexity, code reading, choosing a structure) and as coding problems checked against test cases on the device (JavaScript).
- A starting level from a Codeforces handle (official API) or a LeetCode username (through a small proxy).
- Progress, accuracy by topic, average time to answer.
- Duolingo-style lessons of 5 questions: a lesson progress bar, missed questions come back at the end, and a "Lesson complete" screen with first-try accuracy, average time and streak, then "Next lesson" or "Back to the path". (This replaced the first idea of a pause every 10 questions; LESSON_SIZE can be set to 10.)
- A 7-day streak row on the home screen.
- Teacher groups: a teacher creates a group and shares a 6-letter code; learners sign in with Google and join; the teacher sees solves per day, active learners, accuracy by topic, and a table of each learner's solves, accuracy, average time, streak, level and last activity, with CSV export.
- Admin: bulk upload questions from CSV (prepared in a Google Sheet), export all questions, download a template.
- Offline, free, no ads, backup and restore of progress as a file.

**Out (later)**

- Python in the code runner (Pyodide).
- Counting LeetCode problems solved as daily streak solves (the proxy already returns recent accepted problems).
- Learners seeing each other's progress inside a group (a leaderboard).
- Reminders (notifications), Hindi questions.

## Content model

See the question format in `AGENTS.md`. Bundled questions ship in `content/questions.csv`; admin uploads go to Firestore and override bundled rows with the same id. The app keeps the last good cloud copy.

Why a server database at all: teacher groups need learners' attempts in one shared place. Everything else stays on the device. Firebase was chosen for Google sign-in and a free tier.

## Screens

Today (streak, today's count, a card per section with level and next topic) → Question (MCQ or code) → Progress → Groups (join, teach) → Teacher dashboard → Admin → Settings (starting level, backup).

## How we'll know it works

- Day-7 return rate of learners who solved at least one question.
- Median streak length in teacher groups.
- Share of learners who finish Level 1 in a section.
- Teachers creating a second group.
