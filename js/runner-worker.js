// Runs a learner's JavaScript against the test cases, inside a Web Worker so
// a slow or endless loop can be stopped without freezing the page.

function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

self.onmessage = (e) => {
  const { code, functionName, tests } = e.data;
  const logs = [];
  const console = { log: (...xs) => logs.push(xs.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')) };
  let fn;
  try {
    fn = new Function('console', `"use strict";\n${code}\n;return typeof ${functionName} === 'function' ? ${functionName} : undefined;`)(console);
  } catch (err) {
    self.postMessage({ error: `Your code has an error: ${err.message}`, results: [], logs });
    return;
  }
  if (typeof fn !== 'function') {
    self.postMessage({ error: `Write a function named ${functionName}.`, results: [], logs });
    return;
  }
  const results = tests.map((t, i) => {
    try {
      const args = structuredClone(t.args);
      const got = fn(...args);
      return { i, pass: same(got, t.expected), got, expected: t.expected, args: t.args };
    } catch (err) {
      return { i, pass: false, error: err.message, expected: t.expected, args: t.args };
    }
  });
  self.postMessage({ results, logs: logs.slice(0, 50) });
};
