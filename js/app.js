// 起動・画面切替・操作の割り当て
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { toast, applyTheme, applyScale, wakeLock, relativeTime } from './ui.js';
import { getWork, catalog } from './data.js';
import {
  reader, initReader, openWork, showSection, prevSectionId, nextSectionId, applyReaderSettings,
  togglePlayAt, stopPlayback, playIndex, playableAtOrAfter, savePosition, showBars
} from './reader.js';
import { attachGestures } from './gestures.js';
import { memo, initMemo } from './memo.js';
import { follow } from './follow.js';
import { initSheets, openSheet, closeSheet, sheetOpen, openToc, openRowMenu, openSettings, openHelp, setSetting, setApplySettings } from './sheets.js';
import { renderLibrary } from './library.js';
import { registerSW, isWorkSaved, saveWork } from './offline.js';

const $ = (s) => document.querySelector(s);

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

const goLibrary = () => { location.hash = '#/'; };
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
  onSwipeEnd: (dx, vx) => memo.dragEnd(dx, vx)
});

// ============================================================
// キーボード（PC・タブレット＋キーボード用）
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { if (sheetOpen()) closeSheet(); else if (memo.isOpen) memo.close(); return; }
  if ($('#reader').hidden || sheetOpen()) return;
  const a = reader.anchor.idx;
  switch (e.key) {
    case ' ': e.preventDefault(); speech.unlock(); togglePlayAt(reader.playingIdx >= 0 ? reader.playingIdx : playableAtOrAfter(a)); break;
    case 'j': case 'ArrowDown': if (e.key === 'j' || e.shiftKey) { e.preventDefault(); stepPlay(1); } break;
    case 'k': case 'ArrowUp': if (e.key === 'k' || e.shiftKey) { e.preventDefault(); stepPlay(-1); } break;
    case 'm': case 'ArrowRight': memo.open(); break;
    case 'ArrowLeft': memo.close(); break;
    case 't': openToc(); break;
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
