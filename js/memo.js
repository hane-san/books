// メモ欄（人名辞典・用語集）
// ------------------------------------------------------------
// 読書中に左→右フリックで、左から「英語列の手前まで」せり出す。
// 本文を隠さない非モーダルなので、出したまま英語をタップ再生・スクロールできる。
// 画面に映っている行に出てくる項目は「この画面に登場」として上に表示。
// 中身は作品ごとに data/works/<id>/notes.js（形式は docs/data-format.md）。
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { reader, serialAt, stopPlayback } from './reader.js';
import { loadNotes, notesFirst, escapeHtml } from './data.js';
import { overlays } from './overlays.js';

const $ = (s) => document.querySelector(s);
let notes = null;
let workId = '';
let isOpen = false;
let wide = false;
let width = 0;
let hereTimer = 0;

const el = () => $('#memo');

function computeWidth() {
  const root = getComputedStyle(document.documentElement);
  const min = parseFloat(root.getPropertyValue('--memo-min')) || 190;
  // PC の広い画面：本文の左に十分な余白があれば、本文に重ねず余白に出す
  const rows = document.querySelector('#reader .rows');
  const margin = rows ? rows.getBoundingClientRect().left : 0;
  const side = margin >= CONFIG.memo.sideMinMargin;
  if (side) {
    width = Math.round(Math.min(CONFIG.memo.sideMaxWidth, margin - 12));
  } else {
    // ふだん：左から「英語列の手前まで」
    const en = document.querySelector('.row:not(.heading) .cell.en');
    const left = en ? en.getBoundingClientRect().left : innerWidth * 0.45;
    // 小さい画面では英語に少しもかぶらないよう、最小幅より英語列の位置を優先（ただし狭すぎるときは最小幅）
    width = Math.round(Math.min(innerWidth * 0.96, left >= 120 ? left : Math.max(min, left)));
  }
  el().classList.toggle('side', side);
  el().style.setProperty('--memo-w', `${width}px`);
}
const currentWidth = () => (wide ? el().offsetWidth : width) || width;

export const memo = {
  get isOpen() { return isOpen; },

  async setWork(work) {
    workId = work.id;
    notes = await loadNotes(work);
    $('#memoTitle').textContent = notes?.title || 'メモ';
    $('#memoSub').textContent = work.title;
    if (isOpen) renderBody();
  },

  open() {
    computeWidth();
    renderBody();
    isOpen = true;
    el().classList.remove('dragging');
    el().style.transform = '';
    el().classList.add('open');
    el().setAttribute('aria-hidden', 'false');
    overlays.open('memo', (o) => this.close(o)); // 「戻る」で閉じられるように
  },
  close({ fromHistory = false } = {}) {
    if (!fromHistory) overlays.closed('memo');
    isOpen = false;
    el().classList.remove('dragging');
    el().style.transform = '';
    el().classList.remove('open');
    el().setAttribute('aria-hidden', 'true');
  },
  toggle() { isOpen ? this.close() : this.open(); },
  toggleWide() {
    wide = !wide;
    el().classList.toggle('wide', wide);
  },

  // ---- フリックで引き出す／しまう（指に追従） ----
  canSwipe(dir) {
    if (document.querySelector('.sheet.show')) return false;
    return (!isOpen && dir === 'right') || (isOpen && dir === 'left');
  },
  dragStart() {
    if (!isOpen) { computeWidth(); renderBody(); }
    el().classList.add('dragging');
  },
  dragMove(dx) {
    const W = currentWidth();
    const x = isOpen ? Math.min(0, Math.max(-W, dx)) : Math.min(0, -W + Math.max(0, dx));
    el().style.transform = `translateX(${x}px)`;
  },
  dragEnd(dx, vx) {
    const W = currentWidth();
    const G = CONFIG.gesture;
    if (!isOpen) {
      if (dx > W * G.swipeOpenRatio || vx > G.swipeVelocity) this.open(); else this.close();
    } else {
      if (-dx > W * G.swipeOpenRatio || vx < -G.swipeVelocity) this.close(); else this.open();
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
  return `<button type="button" class="memo-item${here ? ' here' : ''}" data-speak="${escapeHtml(item.en || '')}">`
    + `<b>${escapeHtml(item.ja)}</b>${item.reading ? `<small>（${escapeHtml(item.reading)}）</small>` : ''}`
    + (item.en ? `<span class="en">${escapeHtml(item.en)}</span>` : '')
    + (item.desc ? `<p>${escapeHtml(item.desc)}</p>` : '')
    + (item.descEn ? `<p class="d-en" lang="en-GB">${escapeHtml(item.descEn)}</p>` : '')
    + '</button>';
}

function renderBody() {
  const body = $('#memoBody');
  if (!notes) {
    body.innerHTML = `<p class="memo-empty">この作品のメモはまだありません。<br><br>人名辞典などを <code>data/works/${escapeHtml(workId)}/notes.js</code> に置き、カタログに <code>notes</code> を書くとここに出ます。</p>`;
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

  let locked = 0;
  const hereItems = [];
  const groupsHtml = notes.groups.map(g => {
    const items = (g.items || []).filter(it => { const ok = shown(it); if (!ok) locked++; return ok; });
    items.forEach(it => { if (isHere(it)) hereItems.push(it); });
    if (!items.length) return '';
    return `<div class="memo-group"><span>${escapeHtml(g.label)}</span><span>${items.length}</span></div>` + items.map(it => itemHtml(it, false)).join('');
  }).join('');

  body.innerHTML =
    (hereItems.length ? `<div class="memo-group"><span>この画面に登場</span></div>${hereItems.map(it => itemHtml(it, true)).join('')}` : '')
    + groupsHtml
    + (locked ? `<p class="memo-locked">まだ登場していない項目 ${locked} 件（ネタバレ防止で非表示・設定で解除できます）</p>` : '');
}

export function initMemo() {
  $('#memoBody').addEventListener('click', (e) => {
    const b = e.target.closest('.memo-item');
    if (!b || !b.dataset.speak) return;
    speech.unlock();
    stopPlayback();
    speech.speak(b.dataset.speak);
  });
  reader.hooks.onAnchor.push(() => memo.refreshHere());
  reader.hooks.onSection.push(() => { if (isOpen) { computeWidth(); renderBody(); } });
  addEventListener('resize', () => { if (isOpen) computeWidth(); }, { passive: true });
}
