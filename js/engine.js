// The learning engine. Pure functions over (questions, progress), so it runs
// on the device and is easy to test. No server decides what a learner sees.
//
// Progression: each track has levels 1–4. A level is finished when every
// question in it has been answered correctly once; that unlocks the next
// level. The next question is always the first unsolved one at the lowest
// unlocked level, so questions added later to an earlier level are picked up
// first, and a finished level is never locked again.
//
// Streak: a day counts when at least one question was answered correctly.
// There is a daily goal (3 by default) but no daily limit.

import { levelNums } from './tracks.js';

export const DAILY_GOAL = 3;

export function emptyProgress() {
  return { solved: {}, attempts: [], unlocked: { aptitude: 1, dsa: 1, code: 1 }, startLevel: {}, badgesSeen: [] };
}

export function dayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function byOrder(a, b) {
  const na = Number(a.id), nb = Number(b.id);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return String(a.id).localeCompare(String(b.id));
}

export function levelStatus(questions, progress, track) {
  const out = {};
  for (const level of levelNums(track)) {
    const qs = questions.filter(q => q.track === track && q.level === level);
    const solved = qs.filter(q => progress.solved[q.id]).length;
    out[level] = { total: qs.length, solved, done: qs.length > 0 && solved === qs.length };
  }
  return out;
}

// Highest level the learner may work on. Finishing a level unlocks the next;
// a start level from LeetCode or Codeforces can unlock more up front.
export function unlockedLevel(questions, progress, track) {
  const status = levelStatus(questions, progress, track);
  let level = Math.max(1, progress.unlocked?.[track] || 1, progress.startLevel?.[track] || 1);
  const top = levelNums(track).at(-1);
  while (level < top && (status[level].done || status[level].total === 0)) level++;
  return level;
}

export function nextQuestion(questions, progress, track, { topic = null, skip = [] } = {}) {
  const max = unlockedLevel(questions, progress, track);
  const pool = questions
    .filter(q => q.track === track && q.level <= max && (!topic || q.topic === topic) && !skip.includes(q.id))
    .sort((a, b) => a.level - b.level || byOrder(a, b));
  const start = progress.startLevel?.[track] || 1;
  const fresh = pool.find(q => !progress.solved[q.id] && q.level >= start) || pool.find(q => !progress.solved[q.id]);
  if (fresh) return fresh;
  // Everything unlocked is solved: revise the one solved longest ago.
  return pool.sort((a, b) => (progress.solved[a.id] || 0) - (progress.solved[b.id] || 0))[0] || null;
}

// Where a question sits in its level, for "Question 4 of 13".
export function positionInLevel(questions, progress, q) {
  const qs = questions.filter(x => x.track === q.track && x.level === q.level).sort(byOrder);
  const solved = qs.filter(x => progress.solved[x.id]).length;
  return { n: progress.solved[q.id] ? qs.findIndex(x => x.id === q.id) + 1 : Math.min(solved + 1, qs.length), total: qs.length, solved };
}

// Lessons: each level is cut into short lessons of LESSON_SIZE questions,
// like stops on a Duolingo path. Only one lesson is "current" at a time;
// later ones stay locked until it is done. Lessons below a chosen start
// level stay "open" (optional) rather than blocking.
export const LESSON_SIZE = 5;

export function lessons(questions, track) {
  const out = [];
  for (const level of levelNums(track)) {
    const qs = questions.filter(q => q.track === track && q.level === level).sort(byOrder);
    for (let i = 0; i < qs.length; i += LESSON_SIZE) {
      const n = i / LESSON_SIZE + 1;
      out.push({ key: `${level}-${n}`, level, n, questions: qs.slice(i, i + LESSON_SIZE) });
    }
  }
  return out;
}

export function lessonPath(questions, progress, track) {
  const max = unlockedLevel(questions, progress, track);
  const start = progress.startLevel?.[track] || 1;
  let current = false, number = 0;
  return lessons(questions, track).map(l => {
    const solved = l.questions.filter(q => progress.solved[q.id]).length;
    let state;
    if (solved === l.questions.length) state = 'done';
    else if (l.level < start) state = 'open';
    else if (!current && l.level <= max) { state = 'current'; current = true; }
    else state = 'locked';
    return { ...l, number: ++number, solved, state };
  });
}

export function currentLesson(questions, progress, track) {
  const path = lessonPath(questions, progress, track);
  return path.find(l => l.state === 'current') || path.find(l => l.state === 'open') || null;
}

// Last 7 days for the streak row on the home screen.
export function week(progress, today = new Date()) {
  const days = correctDays(progress);
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    out.push({ key: dayKey(d), label: 'SMTWTFS'[d.getDay()], done: days.has(dayKey(d)), today: i === 0 });
  }
  return out;
}

// Rewards, using Ella's art: streak badges at these day counts, and shells
// (the coin): 1 for each question solved, 5 more for each lesson finished.
export const STREAK_BADGES = [3, 7, 14, 30, 50, 100, 365];
export const SHELLS_PER_SOLVE = 1;
export const SHELLS_PER_LESSON = 5;

export function earnedStreakBadges(progress) {
  const best = bestStreak(progress);
  return STREAK_BADGES.filter(d => best >= d);
}

// The newest streak badge the learner has not been shown yet.
export function unseenStreakBadge(progress) {
  const seen = new Set(progress.badgesSeen || []);
  return earnedStreakBadges(progress).filter(d => !seen.has(`streak-${d}`)).pop() || null;
}

export function shells(questions, progress) {
  const tracks = [...new Set(questions.map(q => q.track))];
  const lessonsDone = tracks.reduce((n, t) => n + lessonPath(questions, progress, t).filter(l => l.state === 'done').length, 0);
  return Object.keys(progress.solved).length * SHELLS_PER_SOLVE + lessonsDone * SHELLS_PER_LESSON;
}

export function checkMcq(q, choiceLetter) {
  return String(choiceLetter).toUpperCase() === q.answer;
}

export function recordAttempt(questions, progress, q, { correct, timeMs, tries = 1, now = Date.now() }) {
  const p = structuredClone(progress);
  const attempt = {
    qid: q.id, track: q.track, topic: q.topic, level: q.level, type: q.type,
    correct: !!correct, timeMs: Math.max(0, Math.round(timeMs || 0)), tries, ts: now, day: dayKey(now),
  };
  p.attempts.push(attempt);
  if (correct && !p.solved[q.id]) p.solved[q.id] = now;
  p.unlocked[q.track] = unlockedLevel(questions, p, q.track);
  return { progress: p, attempt };
}

export function correctDays(progress) {
  return new Set(progress.attempts.filter(a => a.correct).map(a => a.day));
}

export function streak(progress, today = new Date()) {
  const days = correctDays(progress);
  const d = new Date(today);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // today not done yet: streak still alive
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function bestStreak(progress) {
  const days = [...correctDays(progress)].sort();
  let best = 0, run = 0, prev = null;
  for (const k of days) {
    const cur = new Date(k + 'T00:00:00');
    run = prev && (cur - prev) / 86400000 === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = cur;
  }
  return best;
}

export function todayStats(progress, today = new Date()) {
  const k = dayKey(today);
  const solvedToday = new Set(progress.attempts.filter(a => a.day === k && a.correct).map(a => a.qid));
  return { solved: solvedToday.size, goal: DAILY_GOAL, streakSafe: solvedToday.size > 0 };
}

export function summary(attempts) {
  const firstTry = new Map();
  for (const a of attempts) if (!firstTry.has(a.qid)) firstTry.set(a.qid, a);
  const solved = new Set(attempts.filter(a => a.correct).map(a => a.qid));
  const firsts = [...firstTry.values()];
  const times = attempts.filter(a => a.correct).map(a => a.timeMs);
  return {
    attempted: firstTry.size,
    solved: solved.size,
    accuracy: firsts.length ? Math.round(100 * firsts.filter(a => a.correct).length / firsts.length) : 0,
    avgTimeSec: times.length ? Math.round(times.reduce((s, t) => s + t, 0) / times.length / 1000) : 0,
  };
}

// Maps an outside profile to a starting level.
export function levelFromCodeforces(rating) {
  if (!rating) return 1;
  if (rating < 1000) return 1;
  if (rating < 1400) return 2;
  if (rating < 1900) return 3;
  return 4;
}

export function levelFromLeetCode({ solved = 0, contestRating = 0 } = {}) {
  if (contestRating >= 1900 || solved >= 400) return 4;
  if (contestRating >= 1600 || solved >= 150) return 3;
  if (contestRating >= 1400 || solved >= 50) return 2;
  return 1;
}
