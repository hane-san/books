// 起動・画面切替・操作の割り当て
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { toast, applyTheme, applyScale, wakeLock, relativeTime } from './ui.js';
import { getWork, catalog } from './data.js';
import {
  reader, initReader, openWork, showSection, prevSectionId, nextSectionId, applyReaderSettings,
  togglePlayAt, stopPlayback, playIndex, playableAtOrAfter, savePosition, showBars, toggleBookmark
} from './reader.js';
import { attachGestures } from './gestures.js';
import { memo, initMemo } from './memo.js';
import { follow } from './follow.js';
import { initSheets, openSheet, closeSheet, sheetOpen, openToc, openRowMenu, openSettings, openHelp, setSetting, setApplySettings } from './sheets.js';
import { renderLibrary } from './library.js';
import { registerSW, isWorkSaved, saveWork } from './offline.js';
import { overlays } from './overlays.js';
import { platform, applyPlatformAttrs, lockPortrait } from './platform.js';

const $ = (s) => document.querySelector(s);
applyPlatformAttrs(); // <html data-os data-input>：CSS で端末ごとに出し分ける
lockPortrait();

// ============================================================
// 設定の反映
// ============================================================
function applySettings(s, changedKey = null) {
  applyTheme(s.theme);
  applyScale(s.scale);
  applyReaderSettings(s);
  if (!changedKey || changedKey === 'follow') follow.set(s.follow);
  if (!changedKey || changedKey === 'wakeLock') wakeLock.set(s.wakeLock && !$('#reader').hidden);
  $('[data-act="follow"]').setAttribute('aria-pressed', String(!!s.follow));
  $('[data-act="continuous"]').setAttribute('aria-pressed', String(!!s.continuous));
}
setApplySettings(applySettings);

// ============================================================
// 画面切替（#/ = 本棚、#/read/<作品ID>[/<章>/<行>] = 読書）
// ============================================================
function showView(name) {
  $('#library').hidden = name !== 'library';
  $('#reader').hidden = name !== 'reader';
}

async function route() {
  const m = location.hash.match(/^#\/read\/([a-z0-9-]+)(?:\/(\d{3}))?(?:\/(\d+))?/);
  if (m && getWork(m[1])) {
    showView('reader');
    document.title = `${getWork(m[1]).title} — ${CONFIG.appName}`;
    const target = m[2] ? { s: m[2], i: Number(m[3] || 0), f: 0 } : null;
    const result = await openWork(m[1], target);
    if (target) history.replaceState(null, '', `#/read/${m[1]}`); // 位置指定はURLに残さない
    const work = reader.work;
    memo.setWork(work);
    const s = store.settings();
    wakeLock.set(s.wakeLock);
    if (result?.resumed) toast(`前回の続きから（${relativeTime(result.saved.t)}）`);
    if (!s.seenHelp) setTimeout(openHelp, 600);
    autoSaveOffline(work);
  } else {
    overlays.reset();   // 履歴は戻し終えている（または「戻る」で来た）ので、ここでは触らない
    savePosition();
    stopPlayback();
    memo.close();
    closeSheet();
    wakeLock.set(false);
    showView('library');
    document.title = CONFIG.appName;
    scrollTo(0, 0);
    await renderLibrary();
  }
}

async function autoSaveOffline(work) {
  if (!store.settings().autoOffline || !navigator.onLine) return;
  if (await isWorkSaved(work)) return;
  const r = await saveWork(work);
  if (r.ok && reader.work?.id === work.id) toast(`「${work.title}」を端末に保存（圏外でも読めます）`);
}

// メモ・シートの分の履歴を戻し終えてから本棚へ（でないと「戻る」で読書画面に引き戻される）
const goLibrary = async () => { await overlays.closeAll(); location.hash = '#/'; };
const goRead = (id) => { location.hash = `#/read/${id}`; };

// ============================================================
// ボタン
// ============================================================
function toggleSetting(key, labelOn, labelOff) {
  const on = !store.settings()[key];
  speech.unlock();
  setSetting(key, on);
  toast(on ? labelOn : labelOff);
}

document.addEventListener('click', async (e) => {
  const open = e.target.closest('[data-open]');
  if (open) { goRead(open.dataset.open); return; }
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  switch (btn.dataset.act) {
    case 'library': goLibrary(); break;
    case 'toc': openToc(); break;
    case 'memo': memo.toggle(); break;
    case 'memo-close': memo.close(); break;
    case 'memo-wide': memo.toggleWide(); break;
    case 'follow': toggleSetting('follow', '追従 ON：スクロールして止めた位置（▶）を読み上げ', '追従 OFF'); break;
    case 'continuous': toggleSetting('continuous', '連続再生 ON：文をタップするとそこから続けて読みます', '連続再生 OFF'); break;
    case 'settings': openSettings(); break;
    case 'sheet-close': closeSheet(); break;
    case 'prev-section': { const p = prevSectionId(); if (p) { await showSection(p, { edge: 'last' }); savePosition(); } break; }
    case 'next-section': { const n = nextSectionId(); if (n) { await showSection(n, { i: 0 }); savePosition(); } break; }
  }
});
$('#nowPlaying').addEventListener('click', () => stopPlayback());

// ============================================================
// 本文の指操作（タップ再生・長押しメニュー・横フリックでメモ）
// ============================================================
attachGestures($('#reader'), {
  isIgnored: (t) => !!t.closest('.topbar, .bottombar, .now-playing, .sec-nav, .memo-head, button.icon-btn'),
  lastScrollAt: () => reader.lastScrollAt,
  longPressEnabled: () => !store.settings().selectable,
  onTap(row) {
    const idx = Number(row.dataset.i);
    if (row.classList.contains('heading')) return;
    speech.unlock();
    togglePlayAt(idx);
  },
  onLongPress(row) {
    if (row.classList.contains('heading')) return;
    row.classList.add('flash');
    setTimeout(() => row.classList.remove('flash'), 300);
    try { navigator.vibrate?.(12); } catch (_) {}
    openRowMenu(Number(row.dataset.i));
  },
  canSwipe: (dir) => memo.canSwipe(dir),
  onSwipeStart: () => memo.dragStart(),
  onSwipeMove: (dx) => memo.dragMove(dx),
  onSwipeEnd: (dx, vx) => memo.dragEnd(dx, vx),
  onWheelSwipe: (dir) => { if (memo.canSwipe(dir)) dir === 'left' ? memo.open() : memo.close(); }
});

// ネット経由の声が鳴らず端末の声に切り替えたとき（1回だけ知らせる）
let toldFallback = false, toldError = false;
speech.onChange((ev) => {
  if (ev.type === 'error' && !toldError) {
    toldError = true;
    toast('読み上げできませんでした。端末にイギリス英語の声が入っているか、設定（Aa）の「声」をご確認ください', { action: '設定', onAction: () => openSettings(), ms: 6000 });
    return;
  }
  if (ev.type !== 'fallback' || toldFallback) return;
  toldFallback = true;
  toast(`ネット経由の声が使えないので、端末の声（${speech.label(ev.to)}）で読みます`);
});

// ============================================================
// キーボード（PC・タブレット＋キーボード用）
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { if (sheetOpen()) closeSheet(); else if (memo.isOpen) memo.close(); return; }
  if ($('#reader').hidden || sheetOpen()) return;
  if (e.target.closest('button, a, summary') && (e.key === ' ' || e.key === 'Enter')) return; // ボタン自体の操作を優先
  const a = reader.anchor.idx;
  const here = () => { let i = reader.playingIdx >= 0 ? reader.playingIdx : a; return reader.sec?.items[i]?.heading ? playableAtOrAfter(i) : i; };
  switch (e.key) {
    case ' ': e.preventDefault(); speech.unlock(); togglePlayAt(reader.playingIdx >= 0 ? reader.playingIdx : playableAtOrAfter(a)); break;
    case 'j': case 'ArrowDown': if (e.key === 'j' || e.shiftKey) { e.preventDefault(); stepPlay(1); } break;
    case 'k': case 'ArrowUp': if (e.key === 'k' || e.shiftKey) { e.preventDefault(); stepPlay(-1); } break;
    case 'm': memo.toggle(); break;
    case 'ArrowLeft': memo.open(); break;   // メモは右から出る
    case 'ArrowRight': memo.close(); break;
    case 't': openToc(); break;
    case 'f': toggleSetting('follow', '追従 ON', '追従 OFF'); break;
    case 'c': toggleSetting('continuous', '連続再生 ON', '連続再生 OFF'); break;
    case 'b': if (here() >= 0) toggleBookmark(here()); break;
    case 'n': $('[data-act="next-section"]')?.click(); break;
    case 'p': $('[data-act="prev-section"]')?.click(); break;
    case ',': openSettings(); break;
    case '?': openHelp(); break;
  }
});
function stepPlay(dir) {
  const items = reader.sec?.items || [];
  let j = (reader.playingIdx >= 0 ? reader.playingIdx : reader.anchor.idx) + dir;
  while (items[j]?.heading) j += dir;
  if (items[j]) { speech.unlock(); playIndex(j, { scroll: true }); }
}

// ============================================================
// 起動
// ============================================================
async function boot() {
  if (!catalog.length) {
    document.body.innerHTML = '<p class="error">作品カタログ（data/catalog.js）を読み込めませんでした。</p>';
    return;
  }
  initReader();
  initMemo();
  initSheets();
  applySettings(store.settings());
  registerSW(() => toast('新しい版を取り込みました', { action: '再読み込み', onAction: () => location.reload() }));
  addEventListener('hashchange', route);

  // 起動時：前回の本をそのまま開く（本棚は「戻る」で出る）
  const s = store.settings();
  const last = store.lastWork();
  if (!location.hash && s.autoOpenLast && getWork(last) && store.position(last)) {
    history.replaceState(null, '', '#/');
    history.pushState(null, '', `#/read/${last}`);
  }
  await route();
}

boot();

// デバッグ・調整用（コンソールから触れるように）
window.__reader = { reader, store, speech, follow, memo, showBars, openSheet };
