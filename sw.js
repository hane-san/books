// Service Worker：オフラインで読めるようにする
// ------------------------------------------------------------
// ・アプリ本体（HTML/CSS/JS/カタログ/アイコン）は版ごとに事前キャッシュ（VERSION は tools/build.mjs が更新）
// ・作品の本文は 'aozora-data-v1' に保存。手元にあれば即表示し、裏で最新版に更新（stale-while-revalidate）
// ・Google Fonts も一度読んだら保存して、圏外でも同じ書体で表示
const VERSION = 'e0b59f7376';
const SHELL_CACHE = `aozora-shell-${VERSION}`;
const DATA_CACHE = 'aozora-data-v1';
const FONT_CACHE = 'aozora-fonts-v1';
const PRECACHE = /* PRECACHE:START */[
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/base.css",
  "css/library.css",
  "css/reader.css",
  "css/sheets.css",
  "css/theme.css",
  "js/app.js",
  "js/config.js",
  "js/covers.js",
  "js/data.js",
  "js/follow.js",
  "js/gestures.js",
  "js/help.js",
  "js/library.js",
  "js/memo.js",
  "js/offline.js",
  "js/overlays.js",
  "js/page-html.js",
  "js/platform.js",
  "js/playback.js",
  "js/reader.js",
  "js/row-menu.js",
  "js/settings.js",
  "js/sheet.js",
  "js/speech.js",
  "js/store.js",
  "js/text.js",
  "js/toc.js",
  "js/ui.js",
  "js/work.js",
  "data/catalog.js",
  "data/index.generated.js",
  "assets/icons/icon-192.png",
  "assets/icons/icon-maskable-192.png",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-64.png"
]/* PRECACHE:END */;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('aozora-shell-') && k !== SHELL_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

const isFont = (url) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

const offline = () => new Response('', { status: 504, statusText: 'offline' });

// 取ってきて、うまくいったものだけ保存する。保存できなくても（容量不足など）表示は止めない
async function fetchAndStore(request, cache) {
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') await cache.put(request, res.clone()).catch(() => {});
  return res;
}

// 手元にあればすぐ返し、裏で最新版に入れ替える（入れ替えが終わるまで、Service Worker を眠らせない）
async function staleWhileRevalidate(event, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(event.request, { ignoreSearch: true });
  const network = fetchAndStore(event.request, cache).catch(offline);
  if (!cached) return network;
  event.waitUntil(network);
  return cached;
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  return await cache.match(request, { ignoreSearch: cacheName === SHELL_CACHE }) || fetchAndStore(request, cache).catch(offline);
}

// 画面遷移（index.html#/read/... など）は常にアプリ本体を返す
async function appPage(request) {
  const cache = await caches.open(SHELL_CACHE);
  return await cache.match('index.html') || fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (isFont(url)) event.respondWith(cacheFirst(request, FONT_CACHE));
  else if (url.origin !== self.location.origin) return;
  else if (url.pathname.includes('/data/works/')) event.respondWith(staleWhileRevalidate(event, DATA_CACHE));
  else if (request.mode === 'navigate') event.respondWith(appPage(request));
  else event.respondWith(cacheFirst(request, SHELL_CACHE));
});
