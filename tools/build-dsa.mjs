// Rebuilds the DSA rows of content/questions.csv from tools/dsa-content.mjs.
//   node tools/build-dsa.mjs
// Aptitude rows are left as they are. For DSA rows it:
//   - runs every MCQ code snippet and checks that the printed output (or the
//     error, for out: 'THROWS') matches the correct option, so a wrong key
//     can't ship
//   - works out every coding test's expected answer from the reference
//     solution in tests/reference-solutions.mjs
// Older rows listed only by { id, phase } keep their text and move to that phase.

import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseCSV, toCSV } from '../js/csv.js';
import { COLUMNS, normalise } from '../js/content.js';
import { concepts, coding } from './dsa-content.mjs';
import refs from '../tests/reference-solutions.mjs';

const file = new URL('../content/questions.csv', import.meta.url);
const rows = parseCSV(readFileSync(file, 'utf8'));
const byId = new Map(rows.map(r => [String(r.id), r]));
const problems = [];
const out = [];

function runSnippet(code) {
  const lines = [];
  const fmt = x => (x !== null && typeof x === 'object' ? JSON.stringify(x) : String(x));
  try {
    vm.runInNewContext(code, { console: { log: (...xs) => lines.push(xs.map(fmt).join(' ')) }, Math, Number, String, JSON }, { timeout: 1000 });
  } catch {
    return 'THROWS';
  }
  return lines.join('\n');
}

for (const c of concepts) {
  if (!c.q) { // an older row moving to a phase
    const old = byId.get(String(c.id));
    if (!old) { problems.push(`concept ${c.id}: no existing row to move`); continue; }
    out.push({ ...old, track: 'dsa', level: c.phase, topic: c.topic || old.topic });
    continue;
  }
  const idx = c.answer.charCodeAt(0) - 65;
  if (c.code && !c.noRun) {
    const got = runSnippet(c.code);
    const want = c.out ?? c.options[idx];
    if (got !== want) problems.push(`concept ${c.id}: running the code gives ${JSON.stringify(got)}, but the answer says ${JSON.stringify(want)}`);
  }
  if (c.options.some(o => o.includes('|'))) problems.push(`concept ${c.id}: an option contains "|"`);
  out.push({
    id: c.id, track: 'dsa', topic: c.topic, level: c.phase, type: 'mcq',
    question: c.code ? `${c.q}\n${c.code}` : c.q, options: c.options.join('|'), answer: c.answer, explanation: c.explain,
  });
}

for (const p of coding) {
  if (!p.fn) {
    const old = byId.get(String(p.id));
    if (!old) { problems.push(`coding ${p.id}: no existing row to move`); continue; }
    out.push({ ...old, track: 'code', level: p.phase });
    continue;
  }
  const ref = refs[p.fn];
  if (!ref) { problems.push(`coding ${p.id}: add a reference solution for ${p.fn}`); continue; }
  const tests = p.cases.map(args => {
    if (p.kind === 'print') {
      const lines = [];
      ref(...structuredClone(args), s => lines.push(String(s)));
      return { args, output: lines.join('\n') };
    }
    return { args, expected: ref(...structuredClone(args)) };
  });
  out.push({
    id: p.id, track: 'code', topic: p.topic, level: p.phase, type: 'code', question: p.q, explanation: p.hint,
    function_name: p.fn, starter_code: p.starter || `function ${p.fn}(${p.params}) {\n  // your code here\n}`,
    tests: JSON.stringify(tests),
  });
}

// Check every row with the app's own validator.
const seen = new Set();
for (const r of out) {
  const q = normalise(r);
  if (typeof q === 'string') problems.push(q);
  if (seen.has(String(r.id))) problems.push(`id ${r.id} is used twice`);
  seen.add(String(r.id));
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const aptitude = rows.filter(r => r.track === 'aptitude');
const order = (a, b) => a.track.localeCompare(b.track) || Number(a.level) - Number(b.level) || Number(a.id) - Number(b.id);
const dsaRows = out.sort(order);
writeFileSync(file, toCSV([...aptitude, ...dsaRows], COLUMNS));
const count = t => dsaRows.filter(r => r.track === t).length;
console.log(`Wrote ${aptitude.length} aptitude, ${count('dsa')} DSA Concepts and ${count('code')} DSA Coding questions.`);
