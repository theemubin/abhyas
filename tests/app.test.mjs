// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseQuestions, toRow, COLUMNS } from '../js/content.js';
import { parseCSV, toCSV } from '../js/csv.js';
import * as E from '../js/engine.js';
import solutions from './reference-solutions.mjs';

const text = readFileSync(new URL('../content/questions.csv', import.meta.url), 'utf8');
const { questions, errors } = parseQuestions(text);

test('question file has no errors', () => {
  assert.deepEqual(errors, []);
  assert.ok(questions.length >= 40);
});

test('every track has questions at all four levels', () => {
  for (const track of ['aptitude', 'dsa', 'code']) for (const level of [1, 2, 3, 4]) {
    assert.ok(questions.some(q => q.track === track && q.level === level), `${track} level ${level}`);
  }
});

test('every code question passes with its reference solution', () => {
  for (const q of questions.filter(q => q.type === 'code')) {
    const fn = solutions[q.functionName];
    assert.ok(fn, `add a reference solution for ${q.functionName}`);
    for (const t of q.tests) assert.deepEqual(fn(...structuredClone(t.args)), t.expected, `${q.functionName}(${JSON.stringify(t.args)})`);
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

test('a checkpoint comes after every 10 solves in a section', () => {
  let p = E.emptyProgress();
  const apt = questions.filter(q => q.track === 'aptitude');
  let t = 1;
  for (let i = 0; i < 9; i++) p = E.recordAttempt(questions, p, apt[i], { correct: true, timeMs: 2000, now: t++ }).progress;
  assert.equal(E.checkpoint(p, 'aptitude'), null);
  p = E.recordAttempt(questions, p, apt[9], { correct: false, timeMs: 1000, now: t++ }).progress;
  assert.equal(E.checkpoint(p, 'aptitude'), null); // a wrong answer is not a solve
  p = E.recordAttempt(questions, p, apt[9], { correct: true, timeMs: 4000, now: t++ }).progress;
  const cp = E.checkpoint(p, 'aptitude');
  assert.equal(cp.count, 10);
  assert.equal(cp.accuracy, 90);
  assert.equal(E.checkpoint(p, 'dsa'), null);
  p = E.recordAttempt(questions, p, apt[10], { correct: true, timeMs: 1, now: t++ }).progress;
  assert.equal(E.checkpoint(p, 'aptitude'), null);
});

test('coding questions live in their own section', () => {
  assert.ok(questions.filter(q => q.track === 'code').every(q => q.type === 'code'));
  assert.ok(questions.filter(q => q.track !== 'code').every(q => q.type === 'mcq'));
  const r = parseQuestions('id,track,topic,level,type,question,options,answer\n9,dsa,X,1,code,Q,,\n');
  assert.equal(r.questions.length, 0);
});

test('the path marks done, current, open and locked stops', () => {
  let p = E.emptyProgress();
  const first = E.path(questions, p, 'aptitude');
  assert.equal(first[0].state, 'current');
  assert.ok(first.filter(n => n.q.level === 2).every(n => n.state === 'locked'));
  p = E.recordAttempt(questions, p, first[0].q, { correct: true, timeMs: 1 }).progress;
  const after = E.path(questions, p, 'aptitude');
  assert.equal(after[0].state, 'done');
  assert.equal(after[1].state, 'current');
  assert.equal(after[2].state, 'open');
});
