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

export const DAILY_GOAL = 3;

export function emptyProgress() {
  return { solved: {}, attempts: [], unlocked: { aptitude: 1, dsa: 1, code: 1 }, startLevel: {} };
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
  for (const level of [1, 2, 3, 4]) {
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
  while (level < 4 && (status[level].done || status[level].total === 0)) level++;
  return level;
}

export function nextQuestion(questions, progress, track, { topic = null, skip = [] } = {}) {
  const max = unlockedLevel(questions, progress, track);
  const pool = questions
    .filter(q => q.track === track && q.level <= max && (!topic || q.topic === topic) && !skip.includes(q.id))
    .sort((a, b) => a.level - b.level || byOrder(a, b));
  const fresh = pool.find(q => !progress.solved[q.id]);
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

// Every CHECKPOINT questions solved in a section, the learner gets a pause
// with a short recap before moving on.
export const CHECKPOINT = 10;

export function checkpoint(progress, track) {
  const ids = Object.keys(progress.solved);
  const solvedInTrack = new Set(progress.attempts.filter(a => a.track === track && a.correct && ids.includes(a.qid)).map(a => a.qid));
  const count = solvedInTrack.size;
  if (!count || count % CHECKPOINT !== 0) return null;
  // The attempts since the previous checkpoint.
  const firstSolve = new Map();
  for (const a of progress.attempts) if (a.track === track && a.correct && !firstSolve.has(a.qid)) firstSolve.set(a.qid, a.ts);
  const times = [...firstSolve.values()].sort((a, b) => a - b);
  const since = times.length > CHECKPOINT ? times[times.length - CHECKPOINT - 1] : 0;
  return { count, ...summary(progress.attempts.filter(a => a.track === track && a.ts > since)) };
}

// Every question in a section in path order, with its state for the map:
// done, current (the next one to do) or locked.
export function path(questions, progress, track) {
  const max = unlockedLevel(questions, progress, track);
  const next = nextQuestion(questions, progress, track);
  return questions.filter(q => q.track === track).sort((a, b) => a.level - b.level || byOrder(a, b)).map(q => ({
    q,
    state: progress.solved[q.id] ? 'done' : (next && next.id === q.id && !progress.solved[next.id]) ? 'current' : q.level > max ? 'locked' : 'open',
  }));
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
