// 小暖陪伴 — 離線快取。改了程式以後，把 CACHE 的版本號加一。
const CACHE = 'xiaonuan-v12';
// 網路上的小暖上了鎖（build-locked.sh 會把下面改成 true）：那裡的 index.html 是輸入家裡密碼的畫面，
// 小暖自己的程式都加密放在它裡面，所以只快取公開的檔案。在這台 Mac 上試的時候沒有鎖，就照舊快取全部。
const LOCKED = true;
const APP_FILES = ['./style.css', './app.js', './ai.js', './content.js', './content-en.js', './firstaid.js', './guide.js', './smart.js', './know.js', './hant.js'];
const ASSETS = [
  './', './index.html', ...(LOCKED ? [] : APP_FILES),
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './vendor/ai-sdk-1.13.0.mjs',
];
const VERSION = Number(CACHE.replace('xiaonuan-v', ''));
const HOME = new URL('./', self.location).pathname;

// 上鎖的版本，首頁一定是「輸入密碼」的畫面。剛發布的那幾分鐘，網站有可能還給舊的首頁，
// 而舊首頁要的檔案網站上已經沒有了：存了它，下次打開畫面會壞掉。所以不是密碼畫面就不存。
const pageOk = async (res) => !LOCKED || (await res.clone().text()).includes('id="xnlForm"');

// 小暖自己、比這一版舊的快取。同一個網站（amy-hsu.github.io）上還有別的 App（例如 Piano Coach），
// 它們的快取不能動；比這一版新的（下一版正在安裝）也不能動。
const oldCaches = async () => (await caches.keys()).filter((k) => /^xiaonuan-v\d+$/.test(k) && Number(k.slice(10)) < VERSION);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // cache: 'reload' 是一定跟網站拿最新的檔案，不用瀏覽器自己暫存的舊檔
    await c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })));
    // 拿到的首頁還是舊的，就先不換版：手機繼續用上一版，下次打開再試
    if (!(await pageOk(await c.match('./'))) || !(await pageOk(await c.match('./index.html')))) throw new Error('old page');
    await self.skipWaiting();
  })());
});

// 上一版的快取先留著，等下次打開小暖才刪（看下面）
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

// 先用快取（打開快、沒網路也能用），同時在背景問網站有沒有新的；聰明聊天和天氣的請求直接走網路
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const page = req.mode === 'navigate';
    // 小暖的首頁只存一份，網址後面有沒有 ?… 都用它
    const home = page && new URL(req.url).pathname.replace(/index\.html$/, '') === HOME;
    const key = home ? './index.html' : req;
    // 重新打開小暖，畫面就一定是這一版的，上一版的快取這時候才丟
    if (page) await Promise.all((await oldCaches()).map((k) => caches.delete(k)));
    const cached = (await c.match(key, { ignoreSearch: true })) || (page ? await c.match('./index.html') : undefined);
    let saving = Promise.resolve();
    // cache: 'no-cache' 是每次都問網站有沒有新的；沒變的話不會重新下載
    const fresh = fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok && (home || !page)) {
          const copy = res.clone();
          saving = (async () => { if (!home || await pageOk(copy)) await c.put(key, copy); })().catch(() => {});
        }
        return res;
      })
      .catch(() => null);
    if (cached) { e.waitUntil(fresh.then(() => saving)); return cached; }
    const res = await fresh;
    e.waitUntil(saving);
    if (res && res.ok) return res;
    // 換版的那一刻，上一版的畫面可能還沒載完。它要的檔案這一版沒有，就從舊快取拿，畫面才不會壞掉
    for (const k of await oldCaches()) {
      const hit = await (await caches.open(k)).match(req, { ignoreSearch: true });
      if (hit) return hit;
    }
    return res || Response.error();
  })());
});
