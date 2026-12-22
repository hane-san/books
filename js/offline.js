// オフライン（Service Worker と作品データの端末保存）
// ------------------------------------------------------------
// アプリ本体は sw.js が事前キャッシュ。作品の本文は「開いた作品を自動保存」または
// 設定画面の「端末に保存」で、全章を Cache Storage に入れる → 機内・圏外でも読める。
import { workUrls } from './data.js';

export const DATA_CACHE = 'aozora-data-v1'; // sw.js と同じ名前
const hasCache = 'caches' in window;

export function registerSW(onUpdated) {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW 登録失敗', err));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) onUpdated?.();
  });
}

export async function isWorkSaved(work) {
  if (!hasCache) return false;
  try {
    const cache = await caches.open(DATA_CACHE);
    for (const url of workUrls(work)) if (!(await cache.match(url, { ignoreSearch: true }))) return false;
    return true;
  } catch (_) { return false; }
}

// 全作品ぶんをまとめて調べる（作品ごとに1ファイルずつ問い合わせると、本棚を開くたびに数百回になるため）
export async function savedWorkIds(works) {
  if (!hasCache) return new Set();
  try {
    const cache = await caches.open(DATA_CACHE);
    const have = new Set((await cache.keys()).map(r => new URL(r.url).pathname));
    const path = (u) => new URL(u, location.href).pathname;
    return new Set(works.filter(w => workUrls(w).every(u => have.has(path(u)))).map(w => w.id));
  } catch (_) { return new Set(); }
}

export async function saveWork(work, onProgress) {
  if (!hasCache) return { ok: false, reason: 'このブラウザは端末保存に対応していません' };
  try { await navigator.storage?.persist?.(); } catch (_) {}
  const cache = await caches.open(DATA_CACHE);
  const urls = workUrls(work);
  let done = 0, failed = 0;
  for (const url of urls) {
    try {
      if (!(await cache.match(url, { ignoreSearch: true }))) {
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) throw new Error(res.status);
        await cache.put(url, res);
      }
    } catch (_) { failed++; }
    onProgress?.(++done, urls.length);
  }
  return { ok: failed === 0, failed, total: urls.length };
}

export async function removeWork(work) {
  if (!hasCache) return;
  const cache = await caches.open(DATA_CACHE);
  await Promise.all(workUrls(work).map(url => cache.delete(url, { ignoreSearch: true })));
}

export async function storageInfo() {
  try {
    const est = await navigator.storage?.estimate?.();
    const persisted = await navigator.storage?.persisted?.();
    return { usage: est?.usage || 0, quota: est?.quota || 0, persisted: !!persisted };
  } catch (_) { return { usage: 0, quota: 0, persisted: false }; }
}

export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
