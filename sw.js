// Keeps the game playable offline once it has been opened: the page and its icons are cached on
// install, and every file the game fetches later (the hashed scripts) is cached as it comes.
// tools/deploy-pages.sh stamps VERSION with the commit, so each deploy replaces what players have.
const VERSION = 'ladrao-4de4300';
const FILES = ['./', './index.html', './manifest.webmanifest', './capa.jpg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-48.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // the page itself: the network first, so a new deploy shows up; the cache when offline
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res; }).catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html'))));
    return;
  }
  // the published version is always asked of the network
  if (new URL(e.request.url).pathname.endsWith('version.json')) return;
  // everything else has a hashed name or never changes: the cache first
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
