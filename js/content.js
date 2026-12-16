// Questions: the CSV bundled with the app, plus any questions an admin has
// uploaded to the cloud. Cloud rows with the same id replace bundled rows.
// The last good cloud copy is kept, so a bad upload or no network never
// leaves the app empty.

import { parseCSV } from './csv.js';

export const COLUMNS = ['id', 'track', 'topic', 'level', 'type', 'question', 'options', 'answer',
  'explanation', 'function_name', 'starter_code', 'tests'];
export const TRACKS = { aptitude: 'Aptitude', dsa: 'DSA Concepts', code: 'DSA Coding' };
export const TRACK_BLURB = {
  aptitude: 'Quant, reasoning and verbal, CAT, CSAT and placement style',
  dsa: 'Complexity, data structures and reading code, as quick multiple choice',
  code: 'Write real functions and check them against test cases',
};
export const LEVELS = { 1: 'Foundation', 2: 'Intermediate', 3: 'Advanced', 4: 'Expert' };

// Turns a raw CSV row into a question, or returns an error string.
export function normalise(row) {
  const q = {
    id: String(row.id || '').trim(),
    track: String(row.track || '').trim().toLowerCase(),
    topic: String(row.topic || '').trim() || 'General',
    level: Number(row.level),
    type: String(row.type || 'mcq').trim().toLowerCase(),
    question: String(row.question || '').trim(),
    options: String(row.options || '').split('|').map(s => s.trim()).filter(Boolean),
    answer: String(row.answer || '').trim().toUpperCase(),
    explanation: String(row.explanation || '').trim(),
    functionName: String(row.function_name || '').trim(),
    starterCode: String(row.starter_code || ''),
    tests: [],
  };
  if (/^(1|true|yes)$/i.test(String(row.retired || '').trim())) q.retired = true;
  if (!q.id) return 'missing id';
  if (!TRACKS[q.track]) return `id ${q.id}: track must be aptitude, dsa or code`;
  if ((q.track === 'code') !== (q.type === 'code')) return `id ${q.id}: coding questions go in track code, and track code holds only coding questions`;
  if (![1, 2, 3, 4].includes(q.level)) return `id ${q.id}: level must be 1 to 4`;
  if (!q.question) return `id ${q.id}: question is empty`;
  if (q.type === 'mcq') {
    if (q.options.length < 2) return `id ${q.id}: needs at least 2 options separated by |`;
    const idx = q.answer.charCodeAt(0) - 65;
    if (q.answer.length !== 1 || idx < 0 || idx >= q.options.length) return `id ${q.id}: answer must be a letter A–${String.fromCharCode(64 + q.options.length)}`;
  } else if (q.type === 'code') {
    if (!/^[A-Za-z_$][\w$]*$/.test(q.functionName)) return `id ${q.id}: function_name is not a valid name`;
    try { q.tests = JSON.parse(row.tests || '[]'); } catch { return `id ${q.id}: tests is not valid JSON`; }
    if (!Array.isArray(q.tests) || !q.tests.length || !q.tests.every(t => Array.isArray(t.args) && 'expected' in t)) {
      return `id ${q.id}: tests must be a list of {"args": [...], "expected": ...}`;
    }
  } else return `id ${q.id}: type must be mcq or code`;
  return q;
}

export function parseQuestions(text) {
  const questions = [];
  const errors = [];
  const seen = new Set();
  for (const row of parseCSV(text)) {
    const q = normalise(row);
    if (typeof q === 'string') { errors.push(q); continue; }
    if (seen.has(q.id)) { errors.push(`id ${q.id}: used twice`); continue; }
    seen.add(q.id);
    questions.push(q);
  }
  return { questions, errors };
}

export function toRow(q) {
  return {
    id: q.id, track: q.track, topic: q.topic, level: q.level, type: q.type, question: q.question,
    options: (q.options || []).join('|'), answer: q.answer || '', explanation: q.explanation || '',
    function_name: q.functionName || '', starter_code: q.starterCode || '',
    tests: q.type === 'code' ? JSON.stringify(q.tests) : '',
  };
}

export function merge(bundled, cloud) {
  const byId = new Map(bundled.map(q => [q.id, q]));
  for (const q of cloud) byId.set(q.id, q);
  return [...byId.values()].filter(q => !q.retired);
}
