// Everything a learner does stays in this browser. localStorage can throw
// (private mode, storage full), so every call is wrapped.

import { emptyProgress } from './engine.js';

const KEY = 'da.progress.v1';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

export function loadProgress() {
  return { ...emptyProgress(), ...load(KEY, {}) };
}

export function saveProgress(p) { return save(KEY, p); }

// Backup and restore as a file, since nothing is kept on a server.
export function exportProgressFile(p) {
  const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
  download(blob, `abhyas-progress-${new Date().toISOString().slice(0, 10)}.json`);
}

export async function importProgressFile(file) {
  const data = JSON.parse(await file.text());
  if (!data || typeof data.solved !== 'object' || !Array.isArray(data.attempts)) throw new Error('This is not a progress file from this app.');
  return { ...emptyProgress(), ...data };
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
