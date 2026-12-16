// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseQuestions, toRow, COLUMNS } from '../js/content.js';
import { parseCSV, toCSV } from '../js/csv.js';
import * as E from '../js/engine.js';
import solutions from './reference-solutions.mjs';
import { levelNums, DSA_PHASES } from '../js/tracks.js';
import { checkTest } from '../js/judge.js';
import { concepts, coding } from '../tools/dsa-content.mjs';

const text = readFileSync(new URL('../content/questions.csv', import.meta.url), 'utf8');
const { questions, errors } = parseQuestions(text);

test('question file has no errors', () => {
  assert.deepEqual(errors, []);
  assert.ok(questions.length >= 40);
});

test('every section has questions at every level or phase', () => {
  for (const track of ['aptitude', 'dsa', 'code']) for (const level of levelNums(track)) {
    assert.ok(questions.some(q => q.track === track && q.level === level), `${track} level ${level}`);
  }
});

test('every code question passes with its reference solution', () => {
  for (const q of questions.filter(q => q.type === 'code')) {
    const fn = solutions[q.functionName];
    assert.ok(fn, `add a reference solution for ${q.functionName}`);
    for (const t of q.tests) {
      const logs = [];
      const got = fn(...structuredClone(t.args), line => logs.push(String(line)));
      assert.ok(checkTest(t, got, logs).pass, `${q.functionName}(${JSON.stringify(t.args)})`);
    }
  }
});

test('CSV export and import round-trip', () => {
  const again = parseQuestions(toCSV(questions.map(toRow), COLUMNS));
  assert.deepEqual(again.errors, []);
  assert.deepEqual(again.questions, questions);
});

test('bad rows are reported, not loaded', () => {
  const bad = 'id,track,topic,level,type,question,options,answer\n1,maths,X,1,mcq,Q,a|b,A\n2,aptitude,X,9,mcq,Q,a|b,A\n3,aptitude,X,1,mcq,Q,a|b,E\n';
  const r = parseQuestions(bad);
  assert.equal(r.questions.length, 0);
  assert.equal(r.errors.length, 3);
});

test('csv parser handles quotes, commas and newlines', () => {
  const rows = parseCSV('a,b\n"x, y","line1\nline2 ""q"""\n');
  assert.deepEqual(rows, [{ a: 'x, y', b: 'line1\nline2 "q"' }]);
});

test('levels unlock in order and the next question comes from the lowest level', () => {
  let p = E.emptyProgress();
  const apt = questions.filter(q => q.track === 'aptitude');
  assert.equal(E.unlockedLevel(questions, p, 'aptitude'), 1);
  assert.equal(E.nextQuestion(questions, p, 'aptitude').level, 1);
  for (const q of apt.filter(q => q.level === 1)) p = E.recordAttempt(questions, p, q, { correct: true, timeMs: 1000 }).progress;
  assert.equal(E.unlockedLevel(questions, p, 'aptitude'), 2);
  assert.equal(E.nextQuestion(questions, p, 'aptitude').level, 2);
  // A question added later to level 1 is served first, and level 2 stays open.
  const added = [...questions, { ...apt[0], id: 'new-1' }];
  assert.equal(E.nextQuestion(added, p, 'aptitude').id, 'new-1');
  assert.equal(E.unlockedLevel(added, p, 'aptitude'), 2);
});

test('a wrong answer does not solve the question', () => {
  const q = questions[0];
  const p = E.recordAttempt(questions, E.emptyProgress(), q, { correct: false, timeMs: 5000 }).progress;
  assert.equal(p.solved[q.id], undefined);
  assert.equal(E.nextQuestion(questions, p, q.track).id, q.id);
});

test('start level from a coding profile unlocks levels', () => {
  const p = { ...E.emptyProgress(), startLevel: { dsa: 3 } };
  assert.equal(E.unlockedLevel(questions, p, 'dsa'), 3);
  assert.equal(E.levelFromCodeforces(1500), 3);
  assert.equal(E.levelFromLeetCode({ solved: 60 }), 2);
  assert.equal(E.levelFromLeetCode({ solved: 10, contestRating: 1950 }), 4);
});

test('streak needs one correct answer a day and survives until the day ends', () => {
  const q = questions[0];
  let p = E.emptyProgress();
  const day = n => new Date(2026, 11, n, 10).getTime();
  for (const d of [10, 11, 12]) p = E.recordAttempt(questions, p, q, { correct: true, timeMs: 1, now: day(d) }).progress;
  assert.equal(E.streak(p, new Date(2026, 11, 12, 20)), 3);
  assert.equal(E.streak(p, new Date(2026, 11, 13, 9)), 3);  // today not done yet
  assert.equal(E.streak(p, new Date(2026, 11, 14, 9)), 0);  // missed a day
  p = E.recordAttempt(questions, p, q, { correct: false, timeMs: 1, now: day(13) }).progress;
  assert.equal(E.streak(p, new Date(2026, 11, 14, 9)), 0);  // a wrong answer does not count
  assert.equal(E.bestStreak(p), 3);
});

test('no daily limit, and the goal counts distinct questions', () => {
  let p = E.emptyProgress();
  const now = new Date(2026, 11, 16, 9).getTime();
  for (const q of questions.slice(0, 5)) p = E.recordAttempt(questions, p, q, { correct: true, timeMs: 1, now }).progress;
  const t = E.todayStats(p, new Date(now));
  assert.equal(t.solved, 5);
  assert.ok(t.streakSafe);
});

test('position in level counts up as questions are solved', () => {
  let p = E.emptyProgress();
  const lvl1 = questions.filter(q => q.track === 'aptitude' && q.level === 1);
  let pos = E.positionInLevel(questions, p, lvl1[0]);
  assert.deepEqual([pos.n, pos.total, pos.solved], [1, lvl1.length, 0]);
  p = E.recordAttempt(questions, p, lvl1[0], { correct: true, timeMs: 1 }).progress;
  pos = E.positionInLevel(questions, p, lvl1[1]);
  assert.deepEqual([pos.n, pos.solved], [2, 1]);
});


test('coding questions live in their own section', () => {
  assert.ok(questions.filter(q => q.track === 'code').every(q => q.type === 'code'));
  assert.ok(questions.filter(q => q.track !== 'code').every(q => q.type === 'mcq'));
  const r = parseQuestions('id,track,topic,level,type,question,options,answer\n9,dsa,X,1,code,Q,,\n');
  assert.equal(r.questions.length, 0);
});


test('lessons unlock one at a time, like a Duolingo path', () => {
  let p = E.emptyProgress();
  const path0 = E.lessonPath(questions, p, 'aptitude');
  assert.ok(path0.every(l => l.questions.length <= E.LESSON_SIZE && l.questions.every(q => q.level === l.level)));
  assert.equal(path0[0].state, 'current');
  assert.ok(path0.slice(1).every(l => l.state === 'locked'));
  for (const q of path0[0].questions) p = E.recordAttempt(questions, p, q, { correct: true, timeMs: 1 }).progress;
  const path1 = E.lessonPath(questions, p, 'aptitude');
  assert.equal(path1[0].state, 'done');
  assert.equal(path1[1].state, 'current');
  assert.equal(E.nextQuestion(questions, p, 'aptitude').id, path1[1].questions[0].id);
});

test('a chosen start level makes that level current and earlier lessons optional', () => {
  const p = { ...E.emptyProgress(), startLevel: { dsa: 3 } };
  const path = E.lessonPath(questions, p, 'dsa');
  assert.equal(E.currentLesson(questions, p, 'dsa').level, 3);
  assert.ok(path.filter(l => l.level < 3).every(l => l.state === 'open'));
  assert.equal(E.nextQuestion(questions, p, 'dsa').level, 3);
});

test('the week row marks days with a correct answer', () => {
  const q = questions[0];
  const p = E.recordAttempt(questions, E.emptyProgress(), q, { correct: true, timeMs: 1, now: new Date(2026, 11, 15, 9).getTime() }).progress;
  const w = E.week(p, new Date(2026, 11, 16, 9));
  assert.equal(w.length, 7);
  assert.deepEqual(w.slice(-2).map(d => d.done), [true, false]);
  assert.ok(w[6].today);
});

test('streak badges and shells', () => {
  const q = questions[0];
  let p = E.emptyProgress();
  for (const d of [1, 2, 3]) p = E.recordAttempt(questions, p, questions[d], { correct: true, timeMs: 1, now: new Date(2026, 11, d, 9).getTime() }).progress;
  assert.deepEqual(E.earnedStreakBadges(p), [3]);
  assert.equal(E.unseenStreakBadge(p), 3);
  p.badgesSeen.push('streak-3');
  assert.equal(E.unseenStreakBadge(p), null);
  assert.equal(E.shells(questions, p), 3);
  const lesson = E.lessonPath(questions, p, 'aptitude')[0];
  for (const x of lesson.questions) p = E.recordAttempt(questions, p, x, { correct: true, timeMs: 1 }).progress;
  assert.equal(E.shells(questions, p), Object.keys(p.solved).length + E.SHELLS_PER_LESSON);
});

test('DSA follows the roadmap: 10 phases, and the question file matches tools/dsa-content.mjs', () => {
  assert.equal(Object.keys(DSA_PHASES).length, 10);
  assert.equal(DSA_PHASES[6].name, 'Linked Lists & Recursion');
  const ids = new Set(questions.map(q => q.id));
  for (const c of [...concepts, ...coding]) assert.ok(ids.has(String(c.id)), `run npm run build:dsa (missing ${c.id})`);
  for (const c of concepts) assert.equal(questions.find(q => q.id === String(c.id)).level, c.phase);
});

test('printed-output tests ignore spaces at line ends', () => {
  assert.ok(checkTest({ args: [], output: '  *\n ***' }, undefined, ['  *  ', ' ***']).pass);
  assert.ok(!checkTest({ args: [], output: '*\n**' }, undefined, ['**', '*']).pass);
});
