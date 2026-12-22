// 本棚：続きから → 読みかけ → おすすめ → 棚（さがす・時間・気分でしぼる）
// 「続き」の表示を押すとすぐ本文へ。棚とおすすめの本を押すと、作品紹介（js/work.js の「扉」）が開く。
import { store } from './store.js';
import { relativeTime } from './ui.js';
import {
  catalog, shelves, picks, getWork, numbering, sectionLabel, escapeHtml, authorLine, readingMinutes,
  progressOf, minutesLabel, remainingLabel, foldText, loadSection
} from './data.js';
import { savedWorkIds } from './offline.js';
import { install } from './platform.js';
import { coverHtml } from './covers.js';

const $ = (s) => document.querySelector(s);
const MOODS = [...new Set(catalog.flatMap(w => w.mood || []))]; // 札は作品にあるものだけ
const TIMES = [
  { id: 't10', label: '〜10分', hint: 'ひと息に', test: m => m <= 10 },
  { id: 't20', label: '〜20分', hint: '数駅ぶん', test: m => m > 10 && m <= 20 },
  { id: 't60', label: '〜1時間', hint: '車中で', test: m => m > 20 && m <= 60 },
  { id: 'long', label: '長編', hint: '何日かで', test: m => m > 60 }
];
const filter = { q: '', time: '', mood: '', unread: false, saved: false };
let savedIds = new Set();

export async function renderLibrary() {
  savedIds = await savedWorkIds(catalog);
  document.body.classList.toggle('is-offline', navigator.onLine === false);
  await Promise.all([renderResume(), renderReading(), renderPicks()]);
  renderFilters();
  renderShelves();
  renderFoot();
}

// ============================================================
// 続きから・読みかけ
// ============================================================
async function renderResume() {
  const work = getWork(store.lastWork());
  const pos = work ? store.position(work.id) : null;
  const box = $('#resumeCard');
  if (!work || !pos) {
    const first = catalog.find(w => w.start) || catalog[0];
    box.innerHTML = `<div class="resume resume-new"><div class="resume-open">${coverHtml(first)}<span><small>はじめの一冊におすすめ・${escapeHtml(minutesLabel(first))}</small><strong>${escapeHtml(first.title)}</strong><span class="resume-where">${escapeHtml(authorLine(first))}</span></span></div>`
      + `<p>${escapeHtml(first.blurb || '')}</p><div class="btns"><button type="button" class="btn primary" data-work="${first.id}">この本を見る</button><button type="button" class="btn" data-act="lucky"><svg><use href="#i-dice"/></svg>おまかせ</button></div></div>`;
    return;
  }
  const { n, total, pct, done } = await progressOf(work);
  const snippet = await snippetAt(work, pos);
  box.innerHTML = `<div class="resume">
      <button type="button" class="resume-open" data-open="${work.id}">${coverHtml(work)}
        <span><small>${done ? '読み終えた本' : '続きから読む'}・${relativeTime(pos.t)}</small>
          <strong>${escapeHtml(work.title)}</strong>
          <span class="resume-where">${work.sections.length > 1 ? `${escapeHtml(sectionLabel(work, pos.s))}<br>` : ''}${n} / ${total}${done ? '' : `・残り${remainingLabel(work, n, total)}`}</span>
          ${snippet ? `<q>${escapeHtml(snippet)}</q>` : ''}</span></button>
      <span class="bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
      <button type="button" class="btn primary wide" data-open="${work.id}"><svg><use href="#i-play"/></svg>${done ? 'もう一度ひらく' : '続きを読む'}</button>
    </div>`;
}

async function renderReading() {
  const last = store.lastWork();
  const list = (await Promise.all(catalog.filter(w => w.id !== last && store.position(w.id)).map(async w => ({ w, t: store.position(w.id).t || 0, ...(await progressOf(w)) }))))
    .filter(x => !x.done && x.far >= 5)       // ちょっと開いただけの本は出さない
    .sort((a, b) => b.t - a.t).slice(0, 10);
  const box = $('#reading');
  box.hidden = !list.length;
  box.innerHTML = list.length ? `<div class="sec-title"><h2>読みかけ</h2></div><div class="reading-row">${list.map(({ w, pct }) =>
    `<button type="button" class="reading-item" data-open="${w.id}" aria-label="${escapeHtml(w.title)}の続き（${pct}%）">${coverHtml(w)}<span class="bar"><i style="width:${pct}%"></i></span><span class="pct">${pct}%</span></button>`).join('')}</div>` : '';
}

async function snippetAt(work, pos) {
  try {
    const sec = await loadSection(work, pos.s);
    const it = sec.items[pos.i];
    const row = it && !it.heading ? it : sec.items.find(x => !x.heading && x.i >= (pos.i || 0));
    return row ? row.ja.slice(0, 70) : '';
  } catch (_) { return ''; }
}

// ============================================================
// おすすめ：テーマの札 → そのテーマの本（なぜ読むかの解説は全文）
// ============================================================
async function renderPicks() {
  const box = $('#picks');
  const groups = (picks?.groups || []).map(g => ({ ...g, items: g.items.map(it => ({ it, w: getWork(it.id) })).filter(x => x.w) })).filter(g => g.items.length);
  box.hidden = !groups.length;
  if (!groups.length) return;
  let cur = Math.min(store.get('lib:pick', 0), groups.length - 1);
  box.innerHTML = `<div class="sec-title"><h2>${escapeHtml(picks.ja || 'おすすめ')}</h2></div>
    ${picks.note ? `<p class="picks-note">${escapeHtml(picks.note)}</p>` : ''}
    <div class="chips" role="tablist" aria-label="おすすめのテーマ">${groups.map((g, i) => `<button type="button" class="chip" role="tab" data-pick="${i}" aria-selected="${i === cur}">${escapeHtml(g.label)}</button>`).join('')}</div>
    <div class="pick-row" role="tabpanel"></div>`;
  const row = box.querySelector('.pick-row');
  const show = async () => {
    const cards = await Promise.all(groups[cur].items.map(async ({ it, w }) => {
      const p = await progressOf(w);
      const meta = p.done ? '読了' : p.far >= 5 ? `${p.pct}% まで読んだ` : minutesLabel(w);
      return `<button type="button" class="pick" data-work="${w.id}"><span class="pick-top">${coverHtml(w)}<span><strong>${escapeHtml(w.title)}</strong><small>${escapeHtml(w.author || '')}${w.translator ? `<br>${escapeHtml(w.translator)} 訳` : ''}<br>${escapeHtml(meta)}</small></span></span><span class="pick-why">${escapeHtml(it.why)}</span></button>`;
    }));
    row.innerHTML = cards.join('');
    row.scrollLeft = 0;
  };
  box.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
    cur = Number(b.dataset.pick);
    store.set('lib:pick', cur);
    box.querySelectorAll('[data-pick]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    show();
  }));
  await show();
}

// ============================================================
// 本棚：さがす・しぼりこむ
// ============================================================
const active = () => !!(filter.q || filter.time || filter.mood || filter.unread || filter.saved);

function renderFilters() {
  const chip = (key, val, label, icon = '') => `<button type="button" class="chip" data-f="${key}" data-v="${escapeHtml(val)}" aria-pressed="${filter[key] === val}">${icon}${escapeHtml(label)}</button>`;
  $('#libFilters').innerHTML = `<div class="time-row" role="group" aria-label="読む時間でえらぶ">${TIMES.map(t => `<button type="button" data-f="time" data-v="${t.id}" aria-pressed="${filter.time === t.id}">${t.label}<small>${t.hint}</small></button>`).join('')}</div>
    <div class="chips" role="group" aria-label="気分でえらぶ">${MOODS.map(m => chip('mood', m, m)).join('')}${chip('unread', true, 'まだ読んでいない')}${chip('saved', true, '端末に保存ずみ', '<svg><use href="#i-offline"/></svg>')}</div>`;
}

const haystack = new Map();
function matches(w) {
  if (filter.time && !TIMES.find(t => t.id === filter.time).test(readingMinutes(w) || 0)) return false;
  if (filter.mood && !(w.mood || []).includes(filter.mood)) return false;
  if (filter.unread && store.furthest(w.id) >= 5) return false;
  if (filter.saved && !savedIds.has(w.id)) return false;
  if (filter.q) {
    if (!haystack.has(w.id)) haystack.set(w.id, foldText([w.title, w.enTitle, w.author, w.authorEn, w.translator, w.orig, w.blurb, ...(w.mood || [])].filter(Boolean).join(' ')));
    if (!foldText(filter.q).split(/\s+/).filter(Boolean).every(q => haystack.get(w.id).includes(q))) return false;
  }
  return true;
}

// 作品を棚に振り分ける（棚の定義順。棚の指定がない作品は「その他」へ）
function shelfGroups() {
  const map = new Map(shelves.map(sh => [sh.id, { shelf: sh, works: [] }]));
  const other = { shelf: { id: 'other', ja: 'その他' }, works: [] };
  for (const w of catalog) (map.get(w.shelf) || other).works.push(w);
  return [...map.values(), other].filter(g => g.works.length);
}

async function renderShelves() {
  const groups = shelfGroups();
  $('#shelfTotal').textContent = `${catalog.length}作`;
  const tabs = $('#shelfTabs'), box = $('#shelfList');
  if (active()) {
    tabs.hidden = true;
    const found = groups.flatMap(g => g.works.filter(matches));
    const items = await Promise.all(found.map(w => bookItem(w, { withAuthor: true })));
    box.innerHTML = `<div class="result-head"><span>${found.length ? `${found.length}作みつかりました` : 'みつかりませんでした'}</span><button type="button" class="link-btn" data-act="clear-filter">条件をはずす</button></div>`
      + (found.length ? `<ul class="book-list">${items.join('')}</ul>` : `<p class="empty">${filter.saved ? '端末に保存した作品がまだないか、ほかの条件と合っていません。' : '条件をひとつ外すか、別のことばでお試しください。'}</p>`);
    return;
  }
  const cur = groups.find(g => g.shelf.id === store.get('lib:shelf', '')) || groups[0];
  tabs.hidden = false;
  tabs.innerHTML = groups.map(({ shelf, works }) => `<button type="button" role="tab" data-shelf="${escapeHtml(shelf.id)}" aria-selected="${shelf === cur.shelf}">${escapeHtml(shelf.short || shelf.ja)}<small>${works.length}</small></button>`).join('');
  let lastAuthor = null;
  const items = await Promise.all(cur.works.map(w => bookItem(w, { withAuthor: !cur.shelf.byAuthor })));
  const html = cur.works.map((w, i) => {
    const head = cur.shelf.byAuthor && w.author !== lastAuthor
      ? `<li class="shelf-author">${escapeHtml(w.author || '')}${w.authorEn ? `<small lang="en">${escapeHtml(w.authorEn)}</small>` : ''}</li>` : '';
    lastAuthor = w.author;
    return head + items[i];
  }).join('');
  box.innerHTML = `${cur.shelf.note ? `<p class="shelf-note">${escapeHtml(cur.shelf.note)}</p>` : ''}<ul class="book-list">${html}</ul>`;
}

async function bookItem(w, { withAuthor }) {
  const p = await progressOf(w);
  const who = withAuthor ? authorLine(w) : w.translator ? `${w.translator} 訳` : '';
  const sub = [who, w.year ? `${w.year}年` : '', minutesLabel(w), (w.mood || []).join('・')].filter(Boolean).map(x => `<span class="nowrap">${escapeHtml(x)}</span>`).join('　');
  const saved = savedIds.has(w.id);
  const state = p.done ? '<span class="done"><svg><use href="#i-check"/></svg>読了</span>' : p.far >= 5 ? `<span class="bar"><i style="width:${p.pct}%"></i></span><span>${p.pct}%</span>` : '';
  return `<li><button type="button" class="book${saved ? ' saved' : ''}" data-work="${w.id}">${coverHtml(w, 's')}
      <span><span class="book-title">${escapeHtml(w.title)}${w.start ? '<i>はじめの一冊</i>' : ''}</span>
        <span class="book-sub">${sub}</span>
        ${w.blurb ? `<span class="book-blurb">${escapeHtml(w.blurb)}</span>` : ''}
        ${state ? `<span class="book-state">${state}</span>` : ''}</span></button></li>`;
}

// ============================================================
// 操作
// ============================================================
export const library = {
  find() {
    $('#shelfSec').scrollIntoView({ block: 'start' });
    $('#libSearch').focus({ preventScroll: true });
  },
  clearFilter() {
    Object.assign(filter, { q: '', time: '', mood: '', unread: false, saved: false });
    $('#libSearch').value = '';
    renderFilters(); renderShelves();
  },
  // おまかせ：いまの条件に合う、まだ読んでいない作品から一つ選ぶ
  luckyId() {
    const pool = catalog.filter(matches);
    const fresh = pool.filter(w => store.furthest(w.id) < 5);
    const list = fresh.length ? fresh : pool.length ? pool : catalog;
    return list[Math.floor(Math.random() * list.length)].id;
  }
};

export function initLibrary() {
  let timer = 0;
  $('#libSearch').addEventListener('input', (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => { filter.q = e.target.value.trim(); renderShelves(); }, 160);
  });
  $('#libSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); });
  $('#libFilters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    const key = b.dataset.f, v = b.dataset.v === 'true' ? true : b.dataset.v;
    filter[key] = filter[key] === v ? (v === true ? false : '') : v;
    $('#libFilters').querySelectorAll(`[data-f="${key}"]`).forEach(x => x.setAttribute('aria-pressed', String(x === b && !!filter[key])));
    renderShelves();
  });
  $('#shelfTabs').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-shelf]');
    if (!b) return;
    store.set('lib:shelf', b.dataset.shelf);
    const tabs = $('#shelfTabs');
    const stuck = tabs.getBoundingClientRect().top <= 1; // 上に張り付いているときは、新しい棚の頭から見せる
    await renderShelves();
    if (stuck) scrollTo({ top: scrollY + $('#shelfList').getBoundingClientRect().top - tabs.offsetHeight });
  });
  const net = () => { document.body.classList.toggle('is-offline', navigator.onLine === false); };
  addEventListener('online', net); addEventListener('offline', net);
}

// 本棚の下：出典と、ホーム画面に追加（インストール）の案内
function renderFoot() {
  const foot = $('#libFoot');
  const hint = install.hint();
  foot.innerHTML = '日本語は青空文庫（パブリックドメインの訳）、英語はこのアプリ用の訳です。'
    + (install.canPrompt ? '<br><button type="button" class="btn primary" data-install>アプリとしてインストール</button>全画面で開けて、圏外でも読めます' : '')
    + (hint ? `<br>${escapeHtml(hint)}` : '');
  foot.querySelector('[data-install]')?.addEventListener('click', () => install.prompt());
}
install.onChange(() => { if (!$('#library').hidden) renderFoot(); });
