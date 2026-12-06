// 本棚：続きから読むカード＋作品一覧
import { store } from './store.js';
import { relativeTime } from './ui.js';
import { catalog, shelves, picks, getWork, numbering, sectionLabel, escapeHtml, authorLine, readingMinutes } from './data.js';
import { isWorkSaved } from './offline.js';
import { install } from './platform.js';

const $ = (s) => document.querySelector(s);

export async function renderLibrary() {
  // 続きから
  const lastId = store.lastWork();
  const last = getWork(lastId);
  const lastPos = last ? store.position(last.id) : null;
  if (last && lastPos) {
    const num = await numbering(last);
    const pct = Math.floor(((lastPos.n || 1) - 1) / (num.total || 1) * 100);
    const snippet = await snippetAt(last, lastPos);
    $('#resumeCard').innerHTML = `
      <button type="button" class="resume" data-open="${last.id}">
        <small>続きから読む ・ ${relativeTime(lastPos.t)}</small>
        <strong>${escapeHtml(last.icon || '📖')} ${escapeHtml(last.title)}</strong>
        <span class="resume-where">${escapeHtml(sectionLabel(last, lastPos.s))} ・ ${lastPos.n || 1} / ${num.total}（${pct}%）</span>
        ${snippet ? `<q>${escapeHtml(snippet)}</q>` : ''}
        <span class="resume-go">▶ 開く</span>
      </button>`;
  } else {
    $('#resumeCard').innerHTML = '';
  }

  // 作品一覧（棚ごと。棚の中は作者ごとに小見出し）
  const groups = shelfGroups();
  const html = await Promise.all(groups.map(async ({ shelf, works }) => {
    const items = [];
    let lastAuthor = null;
    for (const w of works) {
      if (shelf.byAuthor && w.author !== lastAuthor) {
        items.push(`<li class="shelf-author">${escapeHtml(w.author || '')}${w.authorEn ? `<small>${escapeHtml(w.authorEn)}</small>` : ''}</li>`);
        lastAuthor = w.author;
      }
      items.push(await bookItem(w, shelf));
    }
    const open = store.get(`shelf:${shelf.id}`, !shelf.collapsed);
    return `<details class="shelf" data-shelf="${escapeHtml(shelf.id)}"${open ? ' open' : ''}>
      <summary><span class="shelf-name">${escapeHtml(shelf.ja)}</span>${shelf.en ? `<span class="shelf-en">${escapeHtml(shelf.en)}</span>` : ''}<span class="shelf-count">${works.length}作</span></summary>
      ${shelf.note ? `<p class="shelf-note">${escapeHtml(shelf.note)}</p>` : ''}
      <ul class="book-list">${items.join('')}</ul>
    </details>`;
  }));
  // おすすめ（テーマ別の入口）。棚と同じく畳める
  const pickHtml = await picksBlock();
  const pickCount = picks ? picks.groups.reduce((n, g) => n + g.items.filter(it => getWork(it.id)).length, 0) : 0;
  // 棚が2つ以上あれば、上に「棚へ移動」のボタン列（下のほうの棚までスクロールしなくて済むように）
  const jumps = [...(pickHtml ? [{ id: 'picks', ja: 'おすすめ', n: pickCount }] : []),
    ...groups.map(({ shelf, works }) => ({ id: shelf.id, ja: shelf.ja, n: works.length }))];
  const jump = jumps.length > 1
    ? `<nav class="shelf-jump" aria-label="棚へ移動">${jumps.map(j =>
        `<button type="button" data-jump="${escapeHtml(j.id)}">${escapeHtml(j.ja)}<small>${j.n}</small></button>`).join('')}</nav>`
    : '';
  const box = $('#shelves');
  box.innerHTML = jump + pickHtml + html.join('');
  box.querySelectorAll('details.shelf').forEach(d => d.addEventListener('toggle', () => store.set(`shelf:${d.dataset.shelf}`, d.open)));
  box.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => {
    const d = [...box.querySelectorAll('details.shelf')].find(x => x.dataset.shelf === b.dataset.jump);
    if (!d) return;
    d.open = true;
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    d.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  }));
  renderFoot();
}

// おすすめ：テーマの小見出し → 作品カード（なぜ読むかの解説つき）
async function picksBlock() {
  if (!picks) return '';
  const items = [];
  for (const g of picks.groups) {
    const works = g.items.map(it => ({ it, w: getWork(it.id) })).filter(x => x.w);
    if (!works.length) continue;
    items.push(`<li class="shelf-author">${escapeHtml(g.label)}${g.en ? `<small>${escapeHtml(g.en)}</small>` : ''}</li>`);
    for (const { it, w } of works) items.push(await pickItem(w, it));
  }
  if (!items.length) return '';
  const open = store.get('shelf:picks', true);
  return `<details class="shelf picks" data-shelf="picks"${open ? ' open' : ''}>
      <summary><span class="shelf-name">${escapeHtml(picks.ja || 'おすすめ')}</span>${picks.en ? `<span class="shelf-en">${escapeHtml(picks.en)}</span>` : ''}</summary>
      ${picks.note ? `<p class="shelf-note">${escapeHtml(picks.note)}</p>` : ''}
      <ul class="book-list">${items.join('')}</ul>
    </details>`;
}

async function pickItem(w, it) {
  const num = await numbering(w);
  const pos = store.position(w.id);
  const far = store.furthest(w.id);
  const done = num.total && far >= num.total;
  const pct = num.total ? Math.min(100, Math.round((pos?.n || 0) / num.total * 100)) : 0;
  const min = readingMinutes(w);
  const meta = done ? '読了' : pos ? `${pct}% まで読んだ` : (min ? `約${min}分` : '');
  return `<li><button type="button" class="book pick" data-open="${w.id}">
      <span class="book-emoji">${escapeHtml(w.icon || '📖')}</span>
      <span>
        <span class="book-title">${escapeHtml(w.title)}</span>
        <span class="book-sub"><span class="nowrap">${escapeHtml(authorLine(w))}</span>${meta ? ` ・ <span class="nowrap">${escapeHtml(meta)}</span>` : ''}</span>
        <span class="pick-why">${escapeHtml(it.why)}</span>
      </span>
    </button></li>`;
}

// 本棚の下：出典と、ホーム画面に追加（インストール）の案内
function renderFoot() {
  const foot = $('#libFoot');
  const hint = install.hint();
  foot.innerHTML = `${catalog.length} 作品。日本語は青空文庫（パブリックドメインの訳）、英語はこのアプリ用の訳です。`
    + (install.canPrompt ? '<br><button type="button" class="btn primary install-btn" data-install>アプリとしてインストール</button><small class="install-note">全画面で開けて、圏外でも読めます</small>' : '')
    + (hint ? `<br>📱 ${escapeHtml(hint)}` : '');
  foot.querySelector('[data-install]')?.addEventListener('click', () => install.prompt());
}
install.onChange(() => { if (!$('#library').hidden) renderFoot(); });

// カタログを棚に振り分ける（棚の定義順。棚の指定がない作品は「その他」へ）
function shelfGroups() {
  const defs = shelves.length ? shelves : [];
  const map = new Map(defs.map(sh => [sh.id, { shelf: sh, works: [] }]));
  const other = { shelf: { id: 'other', ja: 'その他' }, works: [] };
  for (const w of catalog) (map.get(w.shelf) || other).works.push(w);
  return [...map.values(), other].filter(g => g.works.length);
}

async function bookItem(w, shelf) {
  const num = await numbering(w);
  const pos = store.position(w.id);
  const far = store.furthest(w.id);
  const pct = num.total ? Math.min(100, Math.round((pos?.n || 0) / num.total * 100)) : 0;
  const done = num.total && far >= num.total;
  const saved = await isWorkSaved(w);
  const min = readingMinutes(w);
  // 訳者名が「神西清／訳」のように泣き別れしないよう、まとまりごとに折り返し禁止にする
  const who = shelf.byAuthor ? (w.translator ? `${w.translator} 訳` : '') : authorLine(w);
  const sub = [w.enTitle ? escapeHtml(w.enTitle) : '', who ? `<span class="nowrap">${escapeHtml(who)}</span>` : '']
    .filter(Boolean).join(' ・ ');
  // 読み味の札と「はじめの一冊」（どれから読むか選びやすいように）
  const tags = [w.start ? '<span class="tag start">はじめの一冊</span>' : '',
    ...(w.mood || []).map(m => `<span class="tag">${escapeHtml(m)}</span>`)].join('');
  const meta = pos ? `${pct}%` : [min ? `約${min}分` : '', `${num.total}文`].filter(Boolean).join('・');
  return `<li><button type="button" class="book" data-open="${w.id}">
      <span class="book-emoji">${escapeHtml(w.icon || '📖')}</span>
      <span>
        <span class="book-title">${escapeHtml(w.title)}</span>
        <span class="book-sub">${sub}</span>
        ${w.blurb ? `<span class="book-blurb">${escapeHtml(w.blurb)}</span>` : ''}
        ${tags ? `<span class="book-tags">${tags}</span>` : ''}
        <span class="book-meta"><span class="book-bar"><i style="width:${pct}%"></i></span>${meta}</span>
      </span>
      <span class="book-side">${done ? '<span class="badge done">読了</span>' : ''}${saved ? '<span class="badge ok"><svg><use href="#i-offline"/></svg>保存済</span>' : ''}</span>
    </button></li>`;
}

async function snippetAt(work, pos) {
  try {
    const { loadSection } = await import('./data.js');
    const sec = await loadSection(work, pos.s);
    const it = sec.items[pos.i];
    const row = it && !it.heading ? it : sec.items.find(x => !x.heading && x.i >= (pos.i || 0));
    return row ? row.ja.slice(0, 70) : '';
  } catch (_) { return ''; }
}
