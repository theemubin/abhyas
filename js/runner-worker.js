// Runs a learner's JavaScript against the test cases, inside a Web Worker so
// a slow or endless loop can be stopped without freezing the page.
//
// A test either checks what the function returns ({"args", "expected"}) or
// what it prints with console.log ({"args", "output"}), for pattern printing.
// Printed output is compared line by line, ignoring spaces at line ends.

import { checkTest } from './judge.js';

self.onmessage = (e) => {
  const { code, functionName, tests } = e.data;
  let logs = [];
  const fmt = x => (x !== null && typeof x === 'object' ? JSON.stringify(x) : String(x));
  const console = { log: (...xs) => logs.push(xs.map(fmt).join(' ')) };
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
  const allLogs = [];
  const results = tests.map((t, i) => {
    logs = [];
    try {
      const got = fn(...structuredClone(t.args));
      const r = checkTest(t, got, logs);
      if ('expected' in t) allLogs.push(...logs);
      return { i, args: t.args, ...r };
    } catch (err) {
      return { i, pass: false, error: err.message, args: t.args, expected: t.expected, output: t.output };
    }
  });
  self.postMessage({ results, logs: allLogs.slice(0, 50) });
};
