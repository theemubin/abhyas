// Starts a fresh worker for each run and stops it after a time limit.

export function runCode(code, functionName, tests, timeoutMs = 3000) {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./runner-worker.js', import.meta.url), { type: 'module' });
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({ error: `Stopped after ${timeoutMs / 1000} seconds. Is there an endless loop?`, results: [], logs: [] });
    }, timeoutMs);
    worker.onmessage = (e) => { clearTimeout(timer); worker.terminate(); resolve(e.data); };
    worker.onerror = (e) => { clearTimeout(timer); worker.terminate(); resolve({ error: e.message || 'Could not run the code.', results: [], logs: [] }); };
    worker.postMessage({ code, functionName, tests });
  });
}
