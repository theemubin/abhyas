// Decides whether one test passed. Shared by the in-app runner and the tests.

export const normaliseOutput = s => String(s).replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');

export function checkTest(t, got, logs) {
  if ('output' in t) {
    const printed = normaliseOutput(logs.join('\n'));
    return { pass: printed === normaliseOutput(t.output), printed, output: t.output };
  }
  return { pass: JSON.stringify(got) === JSON.stringify(t.expected), got, expected: t.expected };
}
