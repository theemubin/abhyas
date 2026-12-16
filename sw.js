// Offline support: the app shell and questions are cached on first visit.
// Questions are fetched network-first so edits arrive, with the cache as
// the fallback when offline. Bump VERSION when shell files change.

const VERSION = 'v7';
const SHELL = [
  './', 'index.html', 'privacy.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'js/app.js', 'js/content.js', 'js/csv.js', 'js/engine.js', 'js/store.js', 'js/runner.js', 'js/runner-worker.js',
  'js/cloud.js', 'js/config.js', 'js/external.js', 'js/tracks.js', 'js/judge.js', 'content/questions.csv',
  'assets/fonts/Baloo2-700.ttf', 'assets/fonts/Synonym-Regular.otf', 'assets/fonts/Synonym-Semibold.otf', 'assets/fonts/Synonym-Bold.otf',
  'assets/rewards/shell.svg', 'assets/rewards/chest-daily-closed.svg', 'assets/rewards/chest-daily-open.svg',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const sameOrigin = url.origin === location.origin;
  const fonts = url.host.endsWith('googleapis.com') || url.host.endsWith('gstatic.com') && url.pathname.includes('/s/');
  if (!sameOrigin && !fonts && !url.host.endsWith('jsdelivr.net')) return; // Firebase and APIs go straight to the network
  if (sameOrigin && (url.pathname.endsWith('.csv') || url.pathname.endsWith('.js') || url.pathname.endsWith('.html') || url.pathname.endsWith('/'))) {
    e.respondWith(fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(VERSION).then(c => c.put(e.request, copy));
    return res;
  })));
});
