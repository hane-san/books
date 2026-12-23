// メモ欄（人名辞典・用語集）
// ------------------------------------------------------------
// 読書中に右→左フリックで、右から英語列の上にせり出す（日本語列は見えたまま）。
// 非モーダルなので、出したまま日本語をタップして英語を再生・スクロールできる。
// 画面に映っている行に出てくる項目は「この画面に登場」として上に表示。
// 中身は作品ごとに data/works/<id>/notes.js（形式は docs/data-format.md）。
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { $ } from './ui.js';
import { escapeHtml, foldText } from './text.js';
import { loadNotes, notesFirst } from './data.js';
import { overlays } from './overlays.js';
import { sheetOpen } from './sheet.js';
import { reader, serialAt } from './reader.js';
import { stopPlayback } from './playback.js';

let notes = null;
let workId = '';
let isOpen = false;
let wide = false;
let width = 0;
let hereTimer = 0;
let query = '';               // しぼりこみの言葉
let drawnHtml = '';           // いま出ている中身（同じなら描き直さない＝読んでいる途中で動かない）
const expanded = new Set();   // 英語の説明まで開いた項目

const el = () => $('#memo');

function computeWidth() {
  const root = getComputedStyle(document.documentElement);
  const min = parseFloat(root.getPropertyValue('--memo-min')) || 190;
  // PC の広い画面：本文に重ねず右側に並べる
  const side = innerWidth >= CONFIG.memo.dockMinWidth;
  if (side) {
    width = CONFIG.memo.sideWidth;
  } else {
    // ふだん：右から英語列の上まで（日本語列は隠さない）
    const en = document.querySelector('.row:not(.heading) .cell.en');
    const left = en ? en.getBoundingClientRect().left : innerWidth * 0.45;
    width = Math.round(Math.min(innerWidth * 0.96, Math.max(min, innerWidth - left)));
  }
  el().classList.toggle('side', side);
  el().style.setProperty('--memo-w', `${width}px`);
  dock();
}
// 右側に並べるとき、本文の右の余白が足りなければ、そのぶん本文を左へ寄せる
function dock() {
  const r = $('#reader');
  const on = isOpen && !wide && el().classList.contains('side');
  const max = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--content-max')) || 1060;
  r.classList.toggle('docked', on && (innerWidth - max) / 2 < width + 16);
  r.classList.toggle('memo-over', isOpen && !wide && !el().classList.contains('side'));
  r.style.setProperty('--dock', `${width}px`);
}
const currentWidth = () => (wide ? el().offsetWidth : width) || width;

export const memo = {
  get isOpen() { return isOpen; },

  async setWork(work) {
    workId = work.id;
    notes = null;
    const loaded = await loadNotes(work);
    if (workId !== work.id) return; // 待つ間に別の作品へ移った
    notes = loaded;
    $('#memoTitle').textContent = notes?.title || 'メモ';
    $('#memoSub').textContent = work.title;
    query = ''; $('#memoSearch').value = '';
    expanded.clear();
    $('#memoSearchBox').hidden = !notes;
    if (isOpen) renderBody();
  },

  open() {
    isOpen = true;
    computeWidth();
    renderBody();
    el().classList.remove('dragging');
    el().style.transform = '';
    el().classList.add('open');
    el().setAttribute('aria-hidden', 'false');
    $('[data-act="memo"]').setAttribute('aria-pressed', 'true');
    overlays.open('memo', (o) => this.close(o)); // 「戻る」で閉じられるように
  },
  close({ fromHistory = false } = {}) {
    if (!fromHistory) overlays.closed('memo');
    isOpen = false;
    dock();
    el().classList.remove('dragging');
    el().style.transform = '';
    el().classList.remove('open');
    el().setAttribute('aria-hidden', 'true');
    $('[data-act="memo"]').setAttribute('aria-pressed', 'false');
    if (el().contains(document.activeElement)) document.activeElement.blur(); // 検索の途中で閉じたらキーボードもしまう
  },
  toggle() { isOpen ? this.close() : this.open(); },
  toggleWide() {
    wide = !wide;
    el().classList.toggle('wide', wide);
    $('[data-act="memo-wide"]').setAttribute('aria-pressed', String(wide));
    dock();
  },

  // ---- フリックで引き出す／しまう（指に追従） ----
  canSwipe(dir) {
    if (sheetOpen()) return false;
    return (!isOpen && dir === 'left') || (isOpen && dir === 'right');
  },
  dragStart() {
    if (!isOpen) { computeWidth(); renderBody(); }
    el().classList.add('dragging');
  },
  dragMove(dx) {
    const W = currentWidth();
    // 右から出る：閉じた位置が +W、開いた位置が 0
    const x = isOpen ? Math.max(0, Math.min(W, dx)) : Math.max(0, W + Math.min(0, dx));
    el().style.transform = `translateX(${x}px)`;
  },
  dragEnd(dx, vx) {
    const W = currentWidth();
    const G = CONFIG.gesture;
    if (!isOpen) {
      if (-dx > W * G.swipeOpenRatio || vx < -G.swipeVelocity) this.open(); else this.close();
    } else {
      if (dx > W * G.swipeOpenRatio || vx > G.swipeVelocity) this.close(); else this.open();
    }
  },

  refreshHere() {
    if (!isOpen || !notes) return;
    clearTimeout(hereTimer);
    hereTimer = setTimeout(renderBody, 200);
  }
};

// 画面に映っている行の本文（日本語＋英語）
function visibleText() {
  const top = 0, bottom = innerHeight;
  const out = [];
  for (const row of reader.rows) {
    const r = row.getBoundingClientRect();
    if (r.bottom < top) continue;
    if (r.top > bottom) break;
    out.push(row.textContent);
  }
  return out.join('\n');
}

function itemHtml(item, here) {
  return `<button type="button" class="memo-item${here ? ' here' : ''}${expanded.has(item.ja) ? ' open' : ''}" data-key="${escapeHtml(item.ja)}" data-speak="${escapeHtml(item.en || '')}">`
    + `<b>${escapeHtml(item.ja)}</b>${item.reading ? `<small>（${escapeHtml(item.reading)}）</small>` : ''}`
    + (item.en ? `<span class="en">${escapeHtml(item.en)}</span>` : '')
    + (item.desc ? `<p>${escapeHtml(item.desc)}</p>` : '')
    + (item.descEn ? `<p class="d-en" lang="en-GB">${escapeHtml(item.descEn)}</p>` : '')
    + '</button>';
}

function renderBody() {
  const body = $('#memoBody');
  const draw = (html) => { if (html !== drawnHtml || !body.firstChild) { body.innerHTML = html; drawnHtml = html; } };
  if (!notes) {
    draw('<p class="memo-empty">この作品の人物・用語メモはまだありません。</p>');
    return;
  }
  const settings = store.settings();
  const first = notesFirst(reader.work);
  const reached = Math.max(store.furthest(workId), reader.sec ? serialAt(reader.anchor.idx) : 0);
  const shown = (item) => {
    const n = item.from ?? first[item.ja];
    return !settings.spoilerGuard || !n || n <= reached;
  };
  const text = visibleText();
  const isHere = (item) => [item.ja, ...(item.aliases || [])].some(k => k && text.includes(k));

  const q = foldText(query);
  const hit = (it) => !q || foldText([it.ja, it.reading, it.en, it.desc, ...(it.aliases || [])].filter(Boolean).join(' ')).includes(q);

  let locked = 0;
  const hereItems = [];
  const groupsHtml = notes.groups.map(g => {
    const items = (g.items || []).filter(it => { const ok = shown(it); if (!ok) locked++; return ok; });
    if (!q) items.forEach(it => { if (isHere(it)) hereItems.push(it); });
    const list = items.filter(it => hit(it) && !hereItems.includes(it)); // 上に出したものは繰り返さない
    if (!list.length) return '';
    return `<div class="memo-group"><span>${escapeHtml(g.label)}</span><span>${list.length}</span></div>` + list.map(it => itemHtml(it, false)).join('');
  }).join('');

  draw((hereItems.length ? `<div class="memo-group"><span>この画面に登場</span></div>${hereItems.map(it => itemHtml(it, true)).join('')}` : '')
    + groupsHtml
    + (locked ? `<p class="memo-locked">まだ登場していない項目 ${locked} 件（ネタバレ防止で隠しています。設定の「その他」で出せます）</p>` : '')
    + (q && !groupsHtml ? '<p class="memo-empty">みつかりませんでした。</p>' : ''));
}

export function initMemo() {
  $('#memoBody').addEventListener('click', (e) => {
    const b = e.target.closest('.memo-item');
    if (!b) return;
    // 押すと英語名を読み上げ、英語の説明を開く（もう一度で閉じる）
    const on = b.classList.toggle('open');
    if (on) expanded.add(b.dataset.key); else expanded.delete(b.dataset.key);
    drawnHtml = '';
    if (!on || !b.dataset.speak) return;
    speech.unlock();
    stopPlayback();
    speech.speak(b.dataset.speak);
  });
  $('#memoSearch').addEventListener('input', (e) => { query = e.target.value.trim(); renderBody(); $('#memoBody').scrollTop = 0; });
  $('#memoSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); });
  reader.hooks.onAnchor.push(() => memo.refreshHere());
  reader.hooks.onSection.push(() => { if (isOpen) { computeWidth(); renderBody(); } });
  addEventListener('resize', () => { if (isOpen) computeWidth(); }, { passive: true });
}
