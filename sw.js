// 小暖陪伴 — 離線快取。改了程式以後，把 CACHE 的版本號加一。
const CACHE = 'xiaonuan-v4';
const ASSETS = [
  './', './index.html', './style.css', './app.js', './ai.js', './content.js', './content-en.js', './firstaid.js', './guide.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './vendor/anthropic-sdk-1.13.0.mjs',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

// 只刪小暖自己的舊快取。同一個網站（amy-hsu.github.io）上還有別的 App（例如 Piano Coach），它們的快取不能動。
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('xiaonuan-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// 先用快取（打開快、沒網路也能用），同時在背景更新；Claude 和天氣的請求直接走網路
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const cached = (await c.match(req, { ignoreSearch: true }))
      || (req.mode === 'navigate' ? await c.match('./index.html') : undefined);
    const fresh = fetch(req)
      .then((res) => { if (res.ok) c.put(req, res.clone()); return res; })
      .catch(() => null);
    if (cached) { e.waitUntil(fresh); return cached; }
    return (await fresh) || Response.error();
  }));
});
