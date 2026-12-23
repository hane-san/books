// 読書画面：作品とページを開く、読書位置、上下のバー、しおり
// ------------------------------------------------------------
// 「いま読んでいる行」＝画面の上から CONFIG.readingLine の高さにある行。
// これを基準に、通し番号表示・続きから読む位置の保存・追従再生を行う。
//
// reader.sec が null の間（読み込み中・読み込み失敗・本棚を見ている間）は、画面に本文がない。
// 位置の計算も保存もしない。ほかの本の位置を書き込まないための約束なので、必ず clearPage() を通して切り替える。
import { CONFIG } from './config.js';
import { store } from './store.js';
import { $, toast, haptic } from './ui.js';
import { getWork, loadSection, loadTitles, remainingLabel, sectionLabel, sectionForSerial, neighbourSection } from './data.js';
import { pageHtml, LOADING_HTML, LOAD_ERROR_HTML } from './page-html.js';
import { plainEnglish } from './text.js';

export const reader = {
  work: null,
  sec: null,              // いま出ているページ（loadSection の結果）
  rows: [],               // .row 要素（sec.items と同じ順）
  anchor: { idx: 0, f: 0 }, // 読んでいる行と、その中の位置（0〜1）
  lastScrollAt: 0,
  autoScrollUntil: 0,     // アプリが動かしているスクロールの間
  userTouchAt: 0,
  retry: null,            // 読み込みに失敗したページを、もう一度開く
  // onLeavePage：ページを片づける直前／onSection：新しいページを出した後
  hooks: { onAnchor: [], onScrollSettled: [], onSection: [], onLeavePage: [] }
};

const page = () => $('#page');
let titles = null;                 // 章題（ある作品だけ）
let tops = [], heights = [];       // 各行の上端（文書の座標）と高さ
let measuredWidth = 0;
let scrollGen = 0;                 // scrollToIndex のたびに進む
let saveTimer = 0, settleTimer = 0, framePending = false;

// ============================================================
// 作品を開く・ページを表示する
// ============================================================
// 読み込みの世代。待っている間に別のページへ移ったら、遅れて届いたほうを捨てる
let generation = 0;

// いま出ているページを片づける（位置を保存し、再生を止める）
function clearPage() {
  savePosition();
  reader.hooks.onLeavePage.forEach(fn => fn());
  cancelRelayout();
  clearTimeout(saveTimer);
  generation++;
  reader.sec = null;
  reader.rows = [];
  reader.anchor = { idx: 0, f: 0 };
  tops = []; heights = [];
}
export const leaveReader = clearPage; // 本棚へ戻るとき

function showPlace(section, serial, progress) {
  $('#tbSection').textContent = section;
  $('#tbPos').innerHTML = serial;
  $('#progressBar').style.width = `${progress * 100}%`;
}

// 戻り値：{ resumed, saved }。待つ間に別の画面へ移っていたら null
export async function openWork(workId, target = null) {
  const work = getWork(workId);
  if (!work) return null;
  clearPage();
  const mine = generation;
  reader.work = work;
  store.setLastWork(work.id);
  $('#tbWork').textContent = work.title;
  showPlace('', '', 0);
  page().innerHTML = LOADING_HTML;

  const saved = store.position(work.id);
  const pos = target || saved || { s: work.sections[0] };
  const loadedTitles = await loadTitles(work);
  // 章の区切り直しで行が隣の章へ移っていても、通し番号で同じ文へ戻る
  const bySerial = pos.n ? await sectionForSerial(work, pos.n) : null;
  if (mine !== generation) return null;
  titles = loadedTitles;
  const sid = bySerial || (work.sections.includes(pos.s) ? pos.s : work.sections[0]);
  const shown = await showSection(sid, { i: pos.i, f: pos.f, n: pos.n });
  return shown === null ? null : { resumed: shown && !target && !!saved, saved };
}

// しおり・保存位置へ：通し番号 n を優先し、なければ章ID＋行index
export async function jumpToSerial(n, { s = null, i = 0 } = {}) {
  const mine = generation;
  const sid = (n && await sectionForSerial(reader.work, n)) || s || reader.work.sections[0];
  return mine === generation ? showSection(sid, { i, n }) : null;
}

// 戻り値：true＝出した／false＝読み込めなかった／null＝待つ間に別のページへ移った
// edge: 'last' ＝そのページの最後の文を出す（前のページへ戻るとき）
export async function showSection(sid, { i = 0, f = 0, n = null, edge = null } = {}) {
  clearPage();
  const mine = generation;
  const work = reader.work;
  page().innerHTML = LOADING_HTML;
  showBars(true); // 失敗したときも、上のバーから本棚や目次へ行けるように
  let sec;
  try {
    sec = await loadSection(work, sid);
  } catch (err) {
    if (mine !== generation) return null;
    console.error(err);
    showPlace('読み込めませんでした', '', 0);
    page().innerHTML = LOAD_ERROR_HTML;
    reader.retry = () => showSection(sid, { i, f, n, edge });
    return false;
  }
  if (mine !== generation) return null;
  reader.sec = sec;
  render();
  measure();
  if (edge === 'last') i = lastPlayable();
  else if (n) i = resolveIndex(i, n);
  if (i === 0 && !f && !edge) pinTop();
  else scrollToIndex(i, f);
  updateAnchor(true);
  reader.hooks.onSection.forEach(fn => fn(sec));
  return true;
}

function render() {
  const { work, sec } = reader;
  page().innerHTML = pageHtml({ work, sec, titles, marks: store.bookmarks(work.id) });
  reader.rows = [...page().querySelectorAll('.row')];
  resizeObserver.observe(page().querySelector('.rows'));
}

// 行index i が通し番号 n の文を指していなければ、n の行を探す
function resolveIndex(i, n) {
  const items = reader.sec.items;
  const it = items[i];
  if (it && (it.heading ? serialAt(i) === n : it.n === n)) return i;
  const j = items.findIndex(x => x.n === n);
  return j >= 0 ? j : i;
}

// 次の章などへ移ったら必ずいちばん上から。iOS の慣性スクロールや、フォント読込・バーの出し入れで
// 位置が押し戻されることがあるので、移った直後に何度か上へ戻す（その間に指で触れたらやめる）
function pinTop() {
  const t0 = performance.now();
  const gen = scrollGen;
  const go = () => {
    // 指で触った・別のスクロール（連続再生の追従など）が始まった・ページを離れたら手を引く
    if (reader.userTouchAt > t0 || gen !== scrollGen || !reader.sec) return;
    if (scrollY !== 0) scrollTo({ top: 0, behavior: 'auto' });
  };
  go();
  requestAnimationFrame(go);
  setTimeout(go, 120);
  setTimeout(go, 400);
}

export const prevSectionId = () => reader.sec && neighbourSection(reader.work, reader.sec.id, -1);
export const nextSectionId = () => reader.sec && neighbourSection(reader.work, reader.sec.id, 1);

// ============================================================
// 位置計算
// ============================================================
function measure() {
  const base = scrollY;
  tops = reader.rows.map(el => el.getBoundingClientRect().top + base);
  heights = reader.rows.map(el => el.offsetHeight || 1);
  measuredWidth = innerWidth;
}

// 文字サイズ変更・フォント読込・回転などで行の高さが変わったら、読んでいる行を保ったまま測り直す
const resizeObserver = new ResizeObserver(() => relayout());
let relayoutTimer = 0;
let relayoutAnchor = null; // 変化が始まった時点の「読んでいる行」。測り直した後にそこへ戻す
function cancelRelayout() {
  resizeObserver.disconnect();
  clearTimeout(relayoutTimer);
  relayoutAnchor = null;
}
function relayout() {
  if (!reader.sec) return;
  relayoutAnchor ??= { ...reader.anchor };
  clearTimeout(relayoutTimer);
  relayoutTimer = setTimeout(() => {
    const { idx, f } = relayoutAnchor;
    relayoutAnchor = null;
    measure();
    scrollToIndex(idx, f);
  }, 60);
}

// 「読んでいる線」の画面上のY。章の冒頭では最初の行から始まり、少しスクロールすると定位置へ移る
// （冒頭の数行が読み飛ばし扱いにならないように）
function lineGeometry() {
  const target = innerHeight * CONFIG.readingLine;
  const a = (tops[0] ?? target) + 4;           // スクロール0のときの最初の行
  const span = Math.max(0, target - a);
  return { target, a, span };
}
function lineY(s = scrollY) {
  const { target, a, span } = lineGeometry();
  if (span <= 0 || s >= span) return target;
  return a + s; // s=0 で最初の行、s=span で定位置 target に一致
}

// 文書座標 docY が「読んでいる線」に来るスクロール量
function scrollForDocY(docY) {
  const { target, a, span } = lineGeometry();
  const s1 = docY - target;
  if (span <= 0 || s1 >= span) return Math.max(0, s1);
  return Math.max(0, (docY - a) / 2);
}

function anchorAt(s = scrollY) {
  if (!tops.length) return { idx: 0, f: 0 };
  // +1.5px：スクロール量は整数に丸められるので、行の頭ちょうどに合わせても1つ前の行と判定しないように
  const raw = s + lineY(s);
  const docY = raw + 1.5;
  let lo = 0, hi = tops.length - 1, idx = 0;
  if (docY < tops[0]) return { idx: 0, f: 0 };
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (tops[mid] <= docY) { idx = mid; lo = mid + 1; } else hi = mid - 1;
  }
  const f = Math.min(1, Math.max(0, (raw - tops[idx]) / heights[idx])); // 位置の割合は丸め前の値で（往復でずれない）
  return { idx, f };
}

export function scrollToIndex(idx, f = 0, smooth = false) {
  scrollGen++;
  if (!tops.length) { scrollTo(0, 0); return; }
  idx = Math.max(0, Math.min(idx, tops.length - 1));
  const top = scrollForDocY(tops[idx] + heights[idx] * f);
  if (smooth) reader.autoScrollUntil = performance.now() + CONFIG.follow.afterAutoScrollMs;
  scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
  if (!smooth) bars.y = scrollY; // アプリが動かしたスクロールでバーを隠さない
}

// ============================================================
// 読み上げられる行（章番号の見出しは飛ばす）
// ============================================================
const items = () => reader.sec?.items || [];
// idx から dir の向きに次の文。なければ -1
export function nextPlayable(idx, dir = 1) {
  const list = items();
  for (let j = idx + dir; j >= 0 && j < list.length; j += dir) if (!list[j].heading) return j;
  return -1;
}
export function playableAtOrAfter(idx) {
  const it = items()[idx];
  if (it && !it.heading) return idx;
  const after = nextPlayable(idx, 1);
  return after >= 0 ? after : nextPlayable(idx, -1);
}
export const lastPlayable = () => Math.max(0, nextPlayable(items().length, -1));
export function serialAt(idx) {
  const j = playableAtOrAfter(idx);
  return j >= 0 ? items()[j].n : reader.sec?.start || 1;
}

// ============================================================
// スクロール監視
// ============================================================
function updateAnchor(force = false) {
  if (!reader.sec || relayoutAnchor) return; // 測り直し待ちの間は古い座標で上書きしない
  const a = anchorAt();
  const changed = force || a.idx !== reader.anchor.idx;
  reader.anchor = a;
  if (changed) {
    const n = serialAt(a.idx);
    const total = reader.sec.total || 1;
    const rest = n >= total ? '読了' : `残り${remainingLabel(reader.work, n, total)}`;
    showPlace(`${sectionLabel(reader.work, reader.sec.id)}・${rest}`, `<b>${n}</b> / ${total}`, n / total);
    reader.rows.forEach((el, j) => el.classList.toggle('anchor', j === a.idx));
    reader.hooks.onAnchor.forEach(fn => fn(a));
  }
  $('#readingLine').style.top = `${lineY()}px`;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(savePosition, CONFIG.savePositionMs);
}

export function savePosition() {
  if (!reader.sec) return;
  const { idx, f } = reader.anchor;
  store.setPosition(reader.work.id, { s: reader.sec.id, i: idx, f: Math.round(f * 1000) / 1000, n: serialAt(idx) });
}

function onScroll() {
  reader.lastScrollAt = performance.now();
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(() => {
    framePending = false;
    if (!reader.sec) return;
    if (innerWidth !== measuredWidth) measure();
    updateAnchor();
    autoHideBars();
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => reader.hooks.onScrollSettled.forEach(fn => fn()), 60);
  });
}

// ---- 上下バーの自動格納 ----
const bars = { y: 0, down: 0, up: 0 };
function autoHideBars() {
  const y = scrollY;
  const d = y - bars.y;
  bars.y = y;
  if (!CONFIG.bars.autoHide) return;
  if (performance.now() < reader.autoScrollUntil) return;
  const nearEnd = y + innerHeight > document.documentElement.scrollHeight - innerHeight * 0.45;
  if (y < 60 || nearEnd) { showBars(true); return; }
  if (d > 0) { bars.down += d; bars.up = 0; if (bars.down > CONFIG.bars.hideAfterPx) showBars(false); }
  else if (d < 0) { bars.up -= d; bars.down = 0; if (bars.up > CONFIG.bars.showAfterPx) showBars(true); }
}
function showBars(on) {
  document.body.classList.toggle('bars-hidden', !on);
}

// ============================================================
// しおり
// ============================================================
export function toggleBookmark(idx) {
  const item = items()[idx];
  if (!item || item.heading) return;
  const added = store.toggleBookmark(reader.work.id, {
    s: reader.sec.id, i: idx, n: item.n, ja: item.ja.slice(0, 80), en: plainEnglish(item.en).slice(0, 120)
  });
  reader.rows[idx]?.classList.toggle('marked', added);
  haptic(10);
  toast(added ? `しおりを挟みました（${item.n}）` : 'しおりを外しました');
}

// ============================================================
// 初期化
// ============================================================
export function initReader() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // 位置の復元はアプリ側で行う
  const touched = () => { reader.userTouchAt = performance.now(); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { if (innerWidth !== measuredWidth) relayout(); else updateAnchor(); }, { passive: true });
  document.addEventListener('touchstart', touched, { passive: true, capture: true });
  document.addEventListener('wheel', touched, { passive: true, capture: true });
  addEventListener('pagehide', savePosition);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') savePosition(); });
}
