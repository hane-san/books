// Service Worker：オフラインで読めるようにする
// ------------------------------------------------------------
// ・アプリ本体（HTML/CSS/JS/カタログ/アイコン）は版ごとに事前キャッシュ（VERSION は tools/build.mjs が更新）
// ・作品の本文は 'aozora-data-v1' に保存。手元にあれば即表示し、裏で最新版に更新（stale-while-revalidate）
// ・Google Fonts も一度読んだら保存して、圏外でも同じ書体で表示
const VERSION = '152ff78397';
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
  "js/library.js",
  "js/memo.js",
  "js/offline.js",
  "js/overlays.js",
  "js/platform.js",
  "js/reader.js",
  "js/sheets.js",
  "js/speech.js",
  "js/store.js",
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

const isData = (url) => url.origin === self.location.origin && url.pathname.includes('/data/works/');
const isFont = (url) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: true });
  const network = fetch(request).then(res => {
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  }).catch(() => null);
  return cached || (await network) || new Response('', { status: 504, statusText: 'offline' });
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
    return res;
  } catch (_) {
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

async function shell(request) {
  const cache = await caches.open(SHELL_CACHE);
  const url = new URL(request.url);
  // 画面遷移（index.html#/read/... など）は常にアプリ本体を返す
  if (request.mode === 'navigate') {
    const hit = await cache.match('index.html') || await cache.match('./');
    if (hit) { fetch(request).catch(() => {}); return hit; }
    return fetch(request);
  }
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res.ok && url.origin === self.location.origin) cache.put(request, res.clone());
    return res;
  } catch (_) {
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (isData(url)) event.respondWith(staleWhileRevalidate(request, DATA_CACHE));
  else if (isFont(url)) event.respondWith(cacheFirst(request, FONT_CACHE));
  else if (url.origin === self.location.origin) event.respondWith(shell(request));
});
