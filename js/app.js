// 起動・画面切替・操作の割り当て
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { $, toast, applyTheme, applyType, syncThemeColor, wakeLock, relativeTime, haptic } from './ui.js';
import { getWork, catalog, repairPositions } from './data.js';
import {
  reader, initReader, openWork, leaveReader, showSection, prevSectionId, nextSectionId, playableAtOrAfter, toggleBookmark
} from './reader.js';
import {
  playback, applyPlaybackSettings, togglePlayAt, togglePlayFromHere, togglePlayCursor, playStep, replay, syncPlayer
} from './playback.js';
import { attachGestures } from './gestures.js';
import { memo, initMemo } from './memo.js';
import { follow } from './follow.js';
import { initSheet, closeSheet, sheetOpen } from './sheet.js';
import { openToc } from './toc.js';
import { openRowMenu } from './row-menu.js';
import { openSettings, setSetting, onSettingChange } from './settings.js';
import { openHelp } from './help.js';
import { renderLibrary, initLibrary, library } from './library.js';
import { openWorkSheet } from './work.js';
import { registerSW, isWorkSaved, saveWork } from './offline.js';
import { overlays } from './overlays.js';
import { applyPlatformAttrs, lockPortrait } from './platform.js';

applyPlatformAttrs(); // <html data-os data-input>：CSS で端末ごとに出し分ける
lockPortrait();

const inLibrary = () => $('#reader').hidden;

// ============================================================
// 設定の反映（changedKey が null なら起動時：すべて）
// ============================================================
function applySettings(s, changedKey = null) {
  const changed = (key) => !changedKey || changedKey === key;
  applyTheme(s.theme);
  applyType(s);
  if (changedKey === 'continuous') playback.flow = !!s.continuous; // 再生中に切り替えたら、その場で効かせる
  applyPlaybackSettings(s);
  const look = document.body.classList;
  look.toggle('hide-serial', !s.showSerial);
  look.toggle('hide-local', !s.showLocal);
  look.toggle('selectable', !!s.selectable);
  look.toggle('follow-on', !!s.follow);
  $('[data-act="follow"]').setAttribute('aria-pressed', String(!!s.follow));
  if (changed('follow')) follow.set(s.follow);
  if (changed('wakeLock')) wakeLock.set(s.wakeLock && !inLibrary());
}
onSettingChange(applySettings);

// ============================================================
// 画面切替（#/ = 本棚、#/read/<作品ID>[/<章>/<行>] = 読書）
// ============================================================
let libraryY = 0; // 本棚のどこを見ていたか（本から戻ったとき、同じ所に戻す）

function showView(name, title) {
  $('#library').hidden = name !== 'library';
  $('#reader').hidden = name !== 'reader';
  document.title = title;
  syncThemeColor(name === 'reader');
}

function route() {
  const m = location.hash.match(/^#\/read\/([a-z0-9-]+)(?:\/(\d{3}))?(?:\/(\d+))?/);
  const work = m && getWork(m[1]);
  return work ? routeToWork(work, m[2] ? { s: m[2], i: Number(m[3] || 0) } : null) : routeToLibrary();
}

async function routeToWork(work, target) {
  if (inLibrary()) libraryY = scrollY;
  showView('reader', `${work.title} — ${CONFIG.appName}`);
  const opened = await openWork(work.id, target);
  if (!opened) return; // 待つ間に別の画面へ移った
  if (target) history.replaceState(history.state, '', `#/read/${work.id}`); // 位置指定はURLに残さない
  memo.setWork(work);
  const s = store.settings();
  wakeLock.set(s.wakeLock);
  if (opened.resumed) toast(`前回の続きから（${relativeTime(opened.saved.t)}）`);
  if (!s.seenHelp) setTimeout(() => { if (!inLibrary()) openHelp(); }, 600);
  autoSaveOffline(work);
}

async function routeToLibrary() {
  overlays.reset();   // 履歴は戻し終えている（または「戻る」で来た）ので、ここでは触らない
  leaveReader();
  memo.close();
  closeSheet();
  wakeLock.set(false);
  showView('library', CONFIG.appName);
  await renderLibrary();
  if (inLibrary()) scrollTo(0, libraryY);
}

async function autoSaveOffline(work) {
  if (!store.settings().autoOffline || !navigator.onLine) return;
  if (await isWorkSaved(work)) return;
  const r = await saveWork(work);
  if (r.ok && reader.sec && reader.work.id === work.id) toast(`「${work.title}」を端末に保存（圏外でも読めます）`);
}

// メモ・シートの分の履歴を戻し終えてから移る（でないと「戻る」で読書画面に引き戻される）
async function goLibrary() {
  await overlays.closeAll();
  location.hash = '#/';
}
async function goRead(id, from) {
  await overlays.closeAll();
  const to = `#/read/${id}${from ? `/${from}` : ''}`;
  if (location.hash === to) route(); else location.hash = to;
}

// ============================================================
// ボタン
// ============================================================
function toggleSetting(key, labelOn, labelOff) {
  const on = !store.settings()[key];
  speech.unlock();
  setSetting(key, on);
  toast(on ? labelOn : labelOff);
}
const toggleFollow = () => toggleSetting('follow', '追従オン：スクロールして止めた所を読み上げます', '追従オフ');

function goPrevious() { const sid = prevSectionId(); if (sid) showSection(sid, { edge: 'last' }); }
function goNext() { const sid = nextSectionId(); if (sid) showSection(sid); }

// 端末の声は、押した操作の中で一度鳴らしておかないと使えない（iPhone）ので、先に unlock する
const withVoice = (fn) => () => { speech.unlock(); fn(); };

// data-act の名前 → 操作
const ACTIONS = {
  'library': goLibrary,
  'toc': () => openToc(),
  'jump': () => openToc('toc', { jump: true }),
  'memo': () => memo.toggle(),
  'memo-close': () => memo.close(),
  'memo-wide': () => memo.toggleWide(),
  'follow': toggleFollow,
  'play': withVoice(togglePlayFromHere),
  'play-toggle': withVoice(togglePlayCursor),
  'play-prev': withVoice(() => playStep(-1)),
  'play-next': withVoice(() => playStep(1)),
  'play-rate': withVoice(cycleRate),
  'continuous': toggleFlow,
  'find': () => library.find(),
  'lucky': () => openWorkSheet(library.luckyId()),
  'clear-filter': () => library.clearFilter(),
  'retry': () => reader.retry?.(),
  'settings': openSettings,
  'sheet-close': () => closeSheet(),
  'prev-section': goPrevious,
  'next-section': goNext
};
document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) { goRead(open.dataset.open, open.dataset.from); return; }
  const work = e.target.closest('[data-work]');
  if (work) { openWorkSheet(work.dataset.work); return; }
  ACTIONS[e.target.closest('[data-act]')?.dataset.act]?.();
});

// 再生の操作：速さを順に変える（鳴っていれば、その文を新しい速さで読み直す）
function cycleRate() {
  const list = CONFIG.speech.rates;
  const now = store.settings().rate;
  const at = list.findIndex(r => Math.abs(r - now) < 0.01);
  setSetting('rate', list[(at + 1) % list.length]);
  replay();
}
// 「連続」：鳴っている間はいまの再生に、止まっている間は次のタップに効く
function toggleFlow() {
  const on = !(playback.on ? playback.flow : store.settings().continuous);
  setSetting('continuous', on);
  syncPlayer();
  toast(on ? '読み終えたら、次の文へ続けます' : 'この文だけ読みます');
}

// ============================================================
// 本文の指操作（タップ再生・長押しメニュー・横フリックでメモ）
// ============================================================
attachGestures($('#reader'), {
  isIgnored: (t) => !!t.closest('.topbar, .bottombar, .player, .sec-nav, .sec-prev, .the-end, .memo-head, .memo-search, button.icon-btn'),
  lastScrollAt: () => reader.lastScrollAt,
  longPressEnabled: () => !store.settings().selectable,
  onTap(row) {
    if (row.classList.contains('heading')) return;
    speech.unlock();
    togglePlayAt(Number(row.dataset.i));
  },
  onLongPress(row) {
    if (row.classList.contains('heading')) return;
    row.classList.add('flash');
    setTimeout(() => row.classList.remove('flash'), 300);
    haptic(12);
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
    toast('読み上げできませんでした。端末にイギリス英語の声が入っているか、設定の「読み上げ」をご確認ください', { action: '設定', onAction: () => openSettings(), ms: 6000 });
    return;
  }
  if (ev.type !== 'fallback' || toldFallback) return;
  toldFallback = true;
  toast(`ネット経由の声が使えないので、端末の声（${speech.label(ev.to)}）で読みます`);
});

// ============================================================
// キーボード（PC・タブレット＋キーボード用）
// ============================================================
const KEYS = {
  ' ': withVoice(() => togglePlayAt(playback.on ? playback.idx : playableAtOrAfter(reader.anchor.idx))),
  j: withVoice(() => playStep(1)),
  k: withVoice(() => playStep(-1)),
  m: () => memo.toggle(),
  ArrowLeft: () => memo.open(),   // メモは右から出る
  ArrowRight: () => memo.close(),
  t: () => openToc(),
  '/': () => openToc('find'),
  f: toggleFollow,
  c: toggleFlow,
  b: () => toggleBookmark(playableAtOrAfter(playback.on ? playback.idx : reader.anchor.idx)),
  n: goNext,
  p: goPrevious,
  ',': openSettings,
  '?': openHelp
};
// Shift＋↓・↑ でも前後の文へ
const withShift = { ArrowDown: KEYS.j, ArrowUp: KEYS.k };

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { if (sheetOpen()) closeSheet(); else if (memo.isOpen) memo.close(); return; }
  if (inLibrary() || sheetOpen()) return;
  if (e.target.closest('button, a, summary') && (e.key === ' ' || e.key === 'Enter')) return; // ボタン自体の操作を優先
  const action = (e.shiftKey && withShift[e.key]) || KEYS[e.key];
  if (!action) return;
  e.preventDefault();
  action();
});

// ============================================================
// 起動
// ============================================================
async function boot() {
  if (!catalog.length) {
    document.body.innerHTML = '<p class="error">作品カタログ（data/catalog.js）を読み込めませんでした。</p>';
    return;
  }
  repairPositions();
  initReader();
  initMemo();
  initSheet();
  initLibrary();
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
window.__reader = { reader, playback, store, speech, follow, memo };
