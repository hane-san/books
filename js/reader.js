// 読書画面：ブロック（日本語｜英語）の描画、読書位置、再生
// ------------------------------------------------------------
// 「いま読んでいる行」＝画面の上から CONFIG.readingLine の高さにある行。
// これを基準に、通し番号表示・続きから読む位置の保存・追従再生を行う。
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { toast, haptic } from './ui.js';
import {
  getWork, loadSection, loadTitles, escapeHtml, englishHtml, plainEnglish, minutesLabel, remainingLabel,
  sectionLabel, sectionPreview, partFor, sectionForSerial, catalog, shelves
} from './data.js';
import { coverHtml } from './covers.js';

const $ = (s) => document.querySelector(s);

export const reader = {
  work: null,
  sec: null,          // loadSection の結果
  titles: null,
  rows: [],           // .row 要素（sec.items と同じ順）
  tops: [], heights: [],
  anchor: { idx: 0, f: 0 },
  playingIdx: -1,     // いま鳴っている行（-1＝鳴っていない）
  cursor: -1,         // 最後に読み上げた行（止めたあとの「前の文・次の文」の起点）
  flow: false,        // いまの再生を次の文へ続けるか
  playToken: 0,
  settings: store.settings(),
  lastScrollAt: 0,
  autoScrollUntil: 0,
  userTouchAt: 0,
  hooks: { onAnchor: [], onScrollSettled: [], onSection: [] },
  _saveTimer: 0,
  _bars: { y: 0, down: 0, up: 0, hidden: false },
  _rafPending: false,
  _scrollGen: 0,
  _width: 0
};

const page = () => $('#page');
// 本棚を見ている間は、位置の計算も保存もしない（裏で動くと、本棚が勝手に動いたり、読書位置が書き換わったりする）
const away = () => $('#reader').hidden;

// ============================================================
// 作品を開く・章を表示する
// ============================================================
export async function openWork(workId, target = null) {
  const work = getWork(workId);
  if (!work) return false;
  stopPlayback();
  reader.work = work;
  store.setLastWork(work.id);
  $('#tbWork').textContent = work.title;
  reader.titles = await loadTitles(work);
  const saved = store.position(work.id);
  const pos = target || saved || { s: work.sections[0], i: 0, f: 0 };
  let sid = work.sections.includes(pos.s) ? pos.s : work.sections[0];
  // 章の区切り直しで行が隣の章へ移っていても、通し番号で同じ文へ戻る
  if (pos.n) sid = (await sectionForSerial(work, pos.n)) || sid;
  await showSection(sid, { i: pos.i ?? 0, f: pos.f ?? 0, n: pos.n ?? null });
  return { resumed: !target && !!saved, saved };
}

// しおり・保存位置へ：通し番号 n を優先し、なければ章ID＋行index
export async function jumpToSerial(n, { s = null, i = 0 } = {}) {
  const sid = (n && await sectionForSerial(reader.work, n)) || s || reader.work.sections[0];
  return showSection(sid, { i, f: 0, n: n || null });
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
  const gen = reader._scrollGen;
  const go = () => {
    // 指で触った・別のスクロール（連続再生の追従など）が始まったら手を引く
    if (reader.userTouchAt > t0 || gen !== reader._scrollGen || !reader.sec) return;
    if (scrollY !== 0) scrollTo({ top: 0, behavior: 'auto' });
  };
  go();
  requestAnimationFrame(go);
  setTimeout(go, 120);
  setTimeout(go, 400);
}

export async function showSection(sid, { i = 0, f = 0, edge = null, n = null } = {}) {
  const work = reader.work;
  stopPlayback();
  cancelRelayout(); // 前の章の「測り直し待ち」を捨てる（新しい章に古い位置を当てないため）
  page().innerHTML = '<div class="loading">読み込み中…</div>';
  try {
    reader.sec = await loadSection(work, sid);
  } catch (err) {
    console.error(err);
    $('#tbSection').textContent = '読み込めませんでした';
    $('#tbPos').textContent = '';
    page().innerHTML = '<div class="error" style="margin-top:40px">このページはまだ端末に保存されていません。<br>電波の良い場所でもう一度お試しください。<br><button type="button" class="btn" data-act="retry">もう一度読み込む</button></div>';
    reader.retry = () => showSection(sid, { i, f, edge, n });
    return false;
  }
  render();
  reader.cursor = -1;
  measure();
  if (edge === 'last') i = lastPlayable();
  else if (n != null) i = resolveIndex(i, n);
  const toTop = i === 0 && !f && !edge;
  if (toTop) scrollTo({ top: 0, behavior: 'auto' });
  else scrollToIndex(i, f, false);
  if (toTop) pinTop();
  showBars(true);
  updateAnchor(true);
  reader.hooks.onSection.forEach(fn => fn(reader.sec));
  return true;
}

const sectionIndex = () => reader.work.sections.indexOf(reader.sec.id);
export const prevSectionId = () => reader.work.sections[sectionIndex() - 1] || null;
export const nextSectionId = () => reader.work.sections[sectionIndex() + 1] || null;

// ============================================================
// 描画
// ============================================================
function headingHtml(item) {
  const work = reader.work;
  const num = item.en;
  const t = reader.titles?.[String(Number(num))];
  const unit = work.headingUnit || '';
  const enWord = work.headingEn || 'Chapter';
  const jaMain = unit ? `第${escapeHtml(item.ja)}${unit}` : escapeHtml(item.ja);
  if (t) {
    return `<div class="cell ja" lang="ja"><span class="kicker">${jaMain}</span>${t.topicJa ? `<span class="topic">${escapeHtml(t.topicJa)}</span>` : ''}<span>${escapeHtml(t.ja)}</span></div>`
      + `<div class="cell en" lang="en-GB"><span class="kicker">${enWord} ${escapeHtml(num)}</span>${t.topicEn ? `<span class="topic">${escapeHtml(t.topicEn)}</span>` : ''}<span>${escapeHtml(t.en)}</span></div>`;
  }
  return `<div class="cell ja" lang="ja">${jaMain}</div><div class="cell en" lang="en-GB">${enWord} ${escapeHtml(num)}</div>`;
}

function render() {
  const { work, sec } = reader;
  // しおり：通し番号で照合（古いしおりは章ID＋行index）
  const markN = new Set(), markI = new Set();
  for (const b of store.bookmarks(work.id)) { if (b.n) markN.add(b.n); else if (b.s === sec.id) markI.add(b.i); }
  const rowsHtml = sec.items.map(item => {
    if (item.heading) return `<div class="row heading" data-i="${item.i}">${headingHtml(item)}</div>`;
    const cls = 'row' + (markN.has(item.n) || markI.has(item.i) ? ' marked' : '') + (item.p ? ' para' : '');
    return `<div class="${cls}" data-i="${item.i}">`
      + `<div class="cell ja" lang="ja"><span class="no"><b>${item.n}</b><small>${item.k}/${sec.count}</small></span><span class="tx">${escapeHtml(item.ja)}</span></div>`
      + `<div class="cell en" lang="en-GB"><span class="tx">${englishHtml(item.en)}</span></div></div>`;
  }).join('');

  const prev = prevSectionId();
  const next = nextSectionId();
  const part = partFor(work, sec.id);
  const partBand = part && part.from === sec.id
    ? `<div class="part-band"><strong>${escapeHtml(part.ja)}</strong>${part.en ? `<span>${escapeHtml(part.en)}</span>` : ''}</div>` : '';
  const end = sec.start + sec.count - 1;
  // 最初のページは作品の扉（題名・作者・長さ）、ほかのページは小さな見出し
  const head = prev
    ? `<div class="sec-head"><button type="button" class="sec-prev" data-act="prev-section" aria-label="前のページ（${escapeHtml(sectionLabel(work, prev))}）"><svg><use href="#i-back"/></svg>前へ</button><h2>${escapeHtml(sectionLabel(work, sec.id))}</h2><span>${sec.count ? `${sec.start}–${end}` : ''}</span></div>`
    : `<header class="title-page">${coverHtml(work)}<div><h1>${escapeHtml(work.title)}</h1>${work.enTitle ? `<p class="en" lang="en-GB">${escapeHtml(work.enTitle)}</p>` : ''}
      <p class="who">${escapeHtml(work.author || '')}${work.translator ? `　${escapeHtml(work.translator)} 訳` : ''}<br>${escapeHtml([minutesLabel(work), `${sec.total}文`, `${work.sections.length}ページ`].filter(Boolean).join('・'))}</p></div></header>`;

  page().innerHTML = `
    ${head}
    ${partBand}
    ${sec.continues ? '<p class="para-cont">前のページから段落がつづいています</p>' : ''}
    <div class="rows${sec.hasParas ? ' has-paras' : ''}">${rowsHtml}</div>
    ${next
      ? `<button type="button" class="sec-nav next" data-act="next-section"><span><small>次のページへ</small><strong>${escapeHtml(sectionLabel(work, next))}</strong><em>${escapeHtml(sectionPreview(work, next))}</em></span><svg><use href="#i-chevron"/></svg></button>`
      : endCard(work)}
  `;
  reader.rows = [...page().querySelectorAll('.row')];
  if (!reader._ro) {
    reader._ro = new ResizeObserver(() => relayout());
  }
  reader._ro.disconnect();
  const rowsEl = page().querySelector('.rows');
  if (rowsEl) reader._ro.observe(rowsEl);
}

// 最後のページの下：おわりの印・出典・次に読む作品・本棚へ
function endCard(work) {
  const src = [work.orig ? `原題 ${work.orig}` : '', work.year ? `${work.year}年` : ''].filter(Boolean).join('・');
  const nx = nextWorkAfter(work);
  return `<div class="the-end">
      <p class="end-mark">読了、おつかれさまでした</p>
      <p class="end-src">${escapeHtml(work.title)}　${escapeHtml(work.author || '')}${work.translator ? `（${escapeHtml(work.translator)} 訳）` : ''}${src ? `<br>${escapeHtml(src)}` : ''}</p>
      ${nx ? `<div class="end-next"><h3>次の一冊</h3><button type="button" class="next-work" data-work="${escapeHtml(nx.id)}">${coverHtml(nx)}<span><strong>${escapeHtml(nx.title)}</strong><small>${escapeHtml([nx.author, minutesLabel(nx)].filter(Boolean).join('・'))}</small>${nx.blurb ? `<p>${escapeHtml(nx.blurb)}</p>` : ''}</span></button></div>` : ''}
      <button type="button" class="btn end-home" data-act="library">本棚へ戻る</button>
    </div>`;
}

// 本棚の並びで次の作品（畳んである棚は、その棚の中でだけ続ける）
function nextWorkAfter(work) {
  const folded = new Set(shelves.filter(sh => sh.collapsed).map(sh => sh.id));
  const order = shelves.map(sh => sh.id);
  const rank = (w) => { const r = order.indexOf(w.shelf); return r < 0 ? order.length : r; };
  const list = catalog
    .map((w, i) => ({ w, i }))
    .filter(({ w }) => folded.has(work.shelf) ? w.shelf === work.shelf : !folded.has(w.shelf))
    .sort((a, b) => rank(a.w) - rank(b.w) || a.i - b.i)
    .map(({ w }) => w);
  const k = list.findIndex(w => w.id === work.id);
  return k >= 0 ? list[k + 1] || null : null;
}

// ============================================================
// 位置計算
// ============================================================
export function measure() {
  const base = scrollY;
  reader.tops = reader.rows.map(el => el.getBoundingClientRect().top + base);
  reader.heights = reader.rows.map(el => el.offsetHeight || 1);
  reader._width = innerWidth;
}

// 文字サイズ変更・フォント読込・回転などで行の高さが変わったら、読んでいる行を保ったまま測り直す
let relayoutTimer = 0;
let relayoutAnchor = null;
function cancelRelayout() {
  reader._ro?.disconnect();
  clearTimeout(relayoutTimer);
  relayoutAnchor = null;
}
function relayout() {
  if (away()) return;
  // 変化が始まった時点の「読んでいる行」を覚えておき、測り直した後にそこへ戻す
  if (!relayoutAnchor) relayoutAnchor = { ...reader.anchor };
  clearTimeout(relayoutTimer);
  relayoutTimer = setTimeout(() => {
    const a = relayoutAnchor;
    relayoutAnchor = null;
    if (!reader.sec || !a || away()) return;
    measure();
    scrollToIndex(a.idx, a.f, false);
  }, 60);
}

// 「読んでいる線」の画面上のY。章の冒頭では最初の行から始まり、少しスクロールすると定位置へ移る
// （冒頭の数行が読み飛ばし扱いにならないように）
function lineGeometry() {
  const target = innerHeight * CONFIG.readingLine;
  const a = (reader.tops[0] ?? target) + 4;           // スクロール0のときの最初の行
  const span = Math.max(0, target - a);
  return { target, a, span };
}
function lineY(s = scrollY) {
  const { target, a, span } = lineGeometry();
  if (span <= 0 || s >= span) return target;
  return a + s; // s=0 で最初の行、s=span で定位置 target に一致
}
export const readingLineY = () => lineY(scrollY);

// 文書座標 docY が「読んでいる線」に来るスクロール量
function scrollForDocY(docY) {
  const { target, a, span } = lineGeometry();
  const s1 = docY - target;
  if (span <= 0 || s1 >= span) return Math.max(0, s1);
  return Math.max(0, (docY - a) / 2);
}

function anchorAt(s = scrollY) {
  const tops = reader.tops;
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
  const f = Math.min(1, Math.max(0, (raw - tops[idx]) / reader.heights[idx])); // 位置の割合は丸め前の値で（往復でずれない）
  return { idx, f };
}

export function scrollToIndex(idx, f = 0, smooth = false) {
  reader._scrollGen++;
  if (!reader.tops.length) { scrollTo(0, 0); return; }
  idx = Math.max(0, Math.min(idx, reader.tops.length - 1));
  const docY = reader.tops[idx] + reader.heights[idx] * f;
  const top = scrollForDocY(docY);
  if (smooth) reader.autoScrollUntil = performance.now() + CONFIG.follow.afterAutoScrollMs;
  scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
  if (!smooth) reader._bars.y = scrollY; // アプリが動かしたスクロールでバーを隠さない
}

export const isHeadingIdx = (idx) => !!reader.sec?.items[idx]?.heading;
function nextPlayable(idx, dir = 1) {
  const items = reader.sec?.items || [];
  for (let j = idx + dir; j >= 0 && j < items.length; j += dir) if (!items[j].heading) return j;
  return -1;
}
export function playableAtOrAfter(idx) {
  const items = reader.sec?.items || [];
  if (items[idx] && !items[idx].heading) return idx;
  const n = nextPlayable(idx, 1);
  return n >= 0 ? n : nextPlayable(idx, -1);
}
function lastPlayable() {
  const items = reader.sec?.items || [];
  for (let j = items.length - 1; j >= 0; j--) if (!items[j].heading) return j;
  return 0;
}
export function serialAt(idx) {
  const j = playableAtOrAfter(idx);
  return j >= 0 ? reader.sec.items[j].n : reader.sec?.start || 1;
}

// ============================================================
// スクロール監視
// ============================================================
function updateAnchor(force = false) {
  if (!reader.sec || relayoutAnchor || away()) return; // 測り直し待ちの間は古い座標で上書きしない
  const a = anchorAt();
  const changed = force || a.idx !== reader.anchor.idx;
  reader.anchor = a;
  if (changed) {
    const n = serialAt(a.idx);
    const total = reader.sec.total || 1;
    $('#tbPos').innerHTML = `<b>${n}</b> / ${total}`;
    $('#progressBar').style.width = `${(n / total) * 100}%`;
    $('#tbSection').textContent = `${sectionLabel(reader.work, reader.sec.id)}・${n >= total ? '読了' : `残り${remainingLabel(reader.work, n, total)}`}`;
    reader.rows.forEach((el, j) => el.classList.toggle('anchor', j === a.idx));
    reader.hooks.onAnchor.forEach(fn => fn(a));
  }
  const line = $('#readingLine');
  if (line) line.style.top = `${lineY(scrollY)}px`;
  schedulePositionSave();
}

function schedulePositionSave() {
  clearTimeout(reader._saveTimer);
  reader._saveTimer = setTimeout(savePosition, CONFIG.savePositionMs);
}
export function savePosition() {
  if (!reader.work || !reader.sec || away()) return;
  const { idx, f } = reader.anchor;
  store.setPosition(reader.work.id, { s: reader.sec.id, i: idx, f: Math.round(f * 1000) / 1000, n: serialAt(idx) });
}

function onScroll() {
  reader.lastScrollAt = performance.now();
  if (reader._rafPending) return;
  reader._rafPending = true;
  requestAnimationFrame(() => {
    reader._rafPending = false;
    if (!reader.sec || document.querySelector('#reader').hidden) return;
    if (innerWidth !== reader._width) measure();
    updateAnchor();
    autoHideBars();
    clearTimeout(reader._settleTimer);
    reader._settleTimer = setTimeout(() => reader.hooks.onScrollSettled.forEach(fn => fn()), 60);
  });
}

// ---- 上下バーの自動格納 ----
function autoHideBars() {
  const b = reader._bars;
  const y = scrollY;
  const d = y - b.y;
  b.y = y;
  if (!CONFIG.bars.autoHide) return;
  if (performance.now() < reader.autoScrollUntil) return;
  const nearEnd = y + innerHeight > document.documentElement.scrollHeight - innerHeight * 0.45;
  if (y < 60 || nearEnd) { showBars(true); return; }
  if (d > 0) { b.down += d; b.up = 0; if (b.down > CONFIG.bars.hideAfterPx) showBars(false); }
  else if (d < 0) { b.up -= d; b.down = 0; if (b.up > CONFIG.bars.showAfterPx) showBars(true); }
}
export function showBars(on) {
  reader._bars.hidden = !on;
  document.body.classList.toggle('bars-hidden', !on);
}

// ============================================================
// 再生
// ============================================================
let idleTimer = 0;
function setPlaying(idx) {
  reader.rows.forEach((el, j) => el.classList.toggle('playing', j === idx));
  reader.playingIdx = idx;
  if (idx >= 0) reader.cursor = idx;
  markWord(null);
  syncPlayer();
}

// 再生の操作（前の文・停止・次の文・速さ・連続）。鳴り終わってもしばらく残し、続けて次の文を押せるようにする
export function syncPlayer() {
  const on = reader.playingIdx >= 0;
  document.body.classList.toggle('is-playing', on);
  const box = $('#player');
  clearTimeout(idleTimer);
  if (on) box.hidden = false;
  else idleTimer = setTimeout(() => { box.hidden = true; }, reader.cursor >= 0 ? CONFIG.speech.playerLingerMs : 0);
  box.querySelector('.pl-flow').setAttribute('aria-pressed', String(on ? reader.flow : !!reader.settings.continuous));
  $('#plRate').textContent = Number(reader.settings.rate).toFixed(1);
  $('.nav-play').setAttribute('aria-label', on ? '読み上げを止める' : 'ここから続けて読み上げ');
}

// 読み上げている単語に下線（CSS Custom Highlight。対応していない端末では何もしない）
const canMark = typeof Highlight === 'function' && !!CSS.highlights;
function markWord(at) {
  if (!canMark) return;
  const node = at && reader.settings.wordMark ? reader.rows[at.idx]?.querySelector('.cell.en .tx')?.firstChild : null;
  if (!node || at.end > node.length) { CSS.highlights.delete('spoken'); return; }
  const r = new Range();
  r.setStart(node, at.start); r.setEnd(node, at.end);
  CSS.highlights.set('spoken', new Highlight(r));
}

export function stopPlayback() {
  reader.playToken++;
  speech.stop();
  setPlaying(-1);
}

// idx の行の英語を読む。flow＝true なら読み終えたら次の行へ（章をまたいでも続ける）
export function playIndex(idx, { scroll = false, rate = null, flow = reader.flow } = {}) {
  if (!reader.sec) return;
  idx = playableAtOrAfter(idx);
  const item = reader.sec.items[idx];
  if (!item || item.heading) return;
  const token = ++reader.playToken;
  reader.flow = flow;
  if (scroll) autoScrollTo(idx);
  setPlaying(idx);
  speech.speak(plainEnglish(item.en), {
    rate,
    onword: (start, end) => { if (token === reader.playToken) markWord({ idx, start, end }); },
    onend: (done) => {
      if (token !== reader.playToken) return;
      if (done && reader.flow) {
        // 次の文へ。操作の表示は出したままにしてチラつかせない
        reader.rows[idx]?.classList.remove('playing');
        markWord(null);
        continueAfter(idx, token);
      } else {
        setPlaying(-1);
      }
    }
  });
}

function continueAfter(idx, token) {
  setTimeout(async () => {
    if (token !== reader.playToken) return;
    const next = nextPlayable(idx, 1);
    if (next >= 0) { playIndex(next, { scroll: true, flow: true }); return; }
    const nsid = nextSectionId();
    if (!nsid) { setPlaying(-1); toast('最後まで読み上げました'); return; }
    const ok = await showSection(nsid, { i: 0 });
    if (ok && reader.playToken === token + 1) playIndex(playableAtOrAfter(0), { scroll: true, flow: true });
  }, CONFIG.speech.gapMs);
}

// 下バー中央の ▶：いま読んでいる行から、続けて読み上げる（鳴っていれば止める）
export function togglePlayFromHere() {
  if (reader.playingIdx >= 0) { stopPlayback(); return; }
  playIndex(reader.anchor.idx, { flow: true, scroll: true });
}

// 再生の操作の ▶／■：止めた文をもう一度
export function togglePlayCursor() {
  if (reader.playingIdx >= 0) stopPlayback();
  else playIndex(reader.cursor >= 0 ? reader.cursor : reader.anchor.idx);
}

// 前の文・次の文（ページもまたぐ）
export async function playStep(dir) {
  if (!reader.sec) return;
  const from = reader.playingIdx >= 0 ? reader.playingIdx : reader.cursor >= 0 ? reader.cursor : reader.anchor.idx;
  const j = nextPlayable(from, dir);
  reader.userTouchAt = 0; // 自分で押したので、画面をその文まで送る
  if (j >= 0) { playIndex(j, { scroll: true }); return; }
  const sid = dir > 0 ? nextSectionId() : prevSectionId();
  if (!sid) return;
  const flow = reader.flow;
  if (await showSection(sid, dir > 0 ? { i: 0 } : { edge: 'last' })) playIndex(dir > 0 ? 0 : lastPlayable(), { flow });
}

// 連続再生中の自動スクロール。直前に指で触っていたら邪魔しない
function autoScrollTo(idx) {
  if (performance.now() - reader.userTouchAt < 2500) return;
  scrollToIndex(idx, 0.15, true);
}

export function togglePlayAt(idx) {
  if (reader.playingIdx === idx && speech.speaking) { stopPlayback(); return; }
  // 続けて読み上げている最中に別の文を押したら、そこから続ける
  playIndex(idx, { flow: reader.playingIdx >= 0 ? reader.flow : !!reader.settings.continuous });
}

// ============================================================
// しおり
// ============================================================
export function toggleBookmark(idx) {
  const item = reader.sec.items[idx];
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
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { if (reader.sec && innerWidth !== reader._width) relayout(); else updateAnchor(); }, { passive: true });
  document.addEventListener('touchstart', () => { reader.userTouchAt = performance.now(); }, { passive: true, capture: true });
  document.addEventListener('wheel', () => { reader.userTouchAt = performance.now(); }, { passive: true, capture: true });
  addEventListener('pagehide', savePosition);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') savePosition(); });
}

export function applyReaderSettings(s) {
  reader.settings = s;
  document.body.classList.toggle('hide-serial', !s.showSerial);
  document.body.classList.toggle('hide-local', !s.showLocal);
  document.body.classList.toggle('selectable', !!s.selectable);
  document.body.classList.toggle('follow-on', !!s.follow);
  syncPlayer();
  speech.setRate(s.rate);
  speech.setVoice(s.voice);
}
