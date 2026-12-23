// 目次・しおり・作品の中の検索（下から出るシート）
import { store } from './store.js';
import { $, toast, relativeTime } from './ui.js';
import { escapeHtml, plainEnglish, foldText } from './text.js';
import { sectionLabel, sectionPreview, numbering, partFor, loadSection, sectionForSerial } from './data.js';
import { openSheet, closeSheet, tabsHtml, switchTab } from './sheet.js';
import { reader, showSection, jumpToSerial, serialAt } from './reader.js';

// jump：上バーの通し番号から開いたとき（番号の移動欄が見えるように、先頭のまま）
export async function openToc(tab = 'toc', { jump = false } = {}) {
  const work = reader.work;
  if (!work) return;
  const num = await numbering(work);
  // ページを読み込めなかった画面でも開ける（読めるページへ移れるように）。そのときは保存してある位置を「いま」とする
  const now = reader.sec ? serialAt(reader.anchor.idx) : store.position(work.id)?.n || 1;
  const marks = store.bookmarks(work.id);
  const pane = (id, html) => `<div data-pane="${id}" ${id === tab ? '' : 'hidden'}>${html}</div>`;

  openSheet(work.title, `
    ${tabsHtml([['toc', '目次'], ['bm', `しおり${marks.length ? ` ${marks.length}` : ''}`], ['find', '検索']], tab)}
    ${pane('toc', jumpHtml(num.total, now) + sectionsHtml(work, num) + creditHtml(work))}
    ${pane('bm', marks.length ? marks.map(b => bookmarkHtml(work, b)).join('') : '<p class="empty">しおりはまだありません。<br>本文の文を長押しすると挟めます。</p>')}
    ${pane('find', '<label class="search"><svg><use href="#i-search"/></svg><input type="search" id="findQ" placeholder="この作品の日本語・英語をさがす" autocomplete="off" enterkeyhint="search" aria-label="この作品の中をさがす"></label><div id="findOut"></div>')}
  `, {
    onMount(body) {
      mountJump(body, work, num.total);
      mountFind(body, work);
      const current = body.querySelector('.toc-item.current');
      // いまの章が下のほうなら、そこまで送っておく（上のほうなら番号の移動欄も見えるように先頭のまま）
      if (!jump && tab === 'toc' && current && current.offsetTop > body.clientHeight * 0.8) body.scrollTop = current.offsetTop - body.clientHeight * 0.4;
      body.addEventListener('click', (e) => onClick(e, body, work));
    }
  });
}

function onClick(e, body, work) {
  const tab = e.target.closest('[data-tab]')?.dataset.tab;
  if (tab) {
    switchTab(body, tab);
    if (tab === 'find') $('#findQ').focus({ preventScroll: true });
    return;
  }
  const del = e.target.closest('[data-del]');
  if (del) { removeBookmark(work, del.closest('.bm-item')); return; }
  const section = e.target.closest('.toc-item');
  if (section) { moveTo(() => showSection(section.dataset.sid)); return; }
  const place = e.target.closest('[data-n]'); // しおり・検索の結果
  if (place) moveTo(() => jumpToSerial(Number(place.dataset.n), { s: place.dataset.s, i: Number(place.dataset.i) || 0 }));
}

// 目次・しおり・検索から本文へ。移ったあと「元の位置に戻る」を出す
async function moveTo(go) {
  const from = reader.sec && { s: reader.sec.id, ...reader.anchor };
  closeSheet();
  const shown = await go();
  if (shown === null || !from) return;
  toast(shown ? '移動しました' : '開けませんでした', {
    action: '元の位置に戻る',
    onAction: () => showSection(from.s, { i: from.idx, f: from.f })
  });
}

// ============================================================
// 目次
// ============================================================
function sectionsHtml(work, num) {
  const far = store.furthest(work.id);
  let lastPart = null;
  return work.sections.map(sid => {
    const part = partFor(work, sid);
    const partHead = part && part !== lastPart ? `<div class="toc-part">${escapeHtml(part.ja)}${part.en ? `　<small>${escapeHtml(part.en)}</small>` : ''}</div>` : '';
    lastPart = part;
    const start = num.starts[sid], count = num.counts[sid] || 0, end = start + count - 1;
    const current = sid === reader.sec?.id;
    const mark = current ? '<svg><use href="#i-play"/></svg>' : far >= end && count > 0 ? '<svg><use href="#i-check"/></svg>' : '';
    return `${partHead}<button type="button" class="toc-item${current ? ' current' : ''}" data-sid="${sid}"${current ? ' aria-current="true"' : ''}>`
      + `<span class="toc-mark">${mark}</span>`
      + `<div><strong>${escapeHtml(sectionLabel(work, sid, { withPart: false }))}</strong><span>${escapeHtml(sectionPreview(work, sid))}</span></div>`
      + `<span class="toc-range">${count ? `${start}–${end}` : ''}</span></button>`;
  }).join('');
}

// 作品の出典（原題・訳者・青空文庫）。目次の最後に出す
function creditHtml(work) {
  // 原題がキリル文字ならロシア語として読ませる（ほかの文字は言語を決めつけない）
  const orig = work.orig && `<span${/\p{Script=Cyrillic}/u.test(work.orig) ? ' lang="ru"' : ''}>${escapeHtml(work.orig)}</span>`;
  const lines = [
    (work.author || work.authorEn) && `作：${escapeHtml(work.author)}${work.authorEn ? `（${escapeHtml(work.authorEn)}）` : ''}`,
    (orig || work.year) && `原題：${orig || ''}${work.year ? `（${escapeHtml(work.year)}）` : ''}`,
    work.translator && `日本語訳：${escapeHtml(work.translator)}`,
    '英語：このアプリ用の訳（British English）',
    work.aozora ? `底本：<a href="${escapeHtml(work.aozora)}" target="_blank" rel="noopener">青空文庫の図書カード</a>` : '底本：青空文庫'
  ];
  return `<div class="toc-credit">${lines.filter(Boolean).map(l => `<p>${l}</p>`).join('')}</div>`;
}

// 通し番号で移動：つまみを動かすと、その文の書き出しが見える
const jumpHtml = (total, now) => total <= 1 ? '' : `<form class="jump"><div class="jump-top"><label>通し番号 <input type="number" inputmode="numeric" min="1" max="${total}" value="${now}" id="jumpN"> / ${total}</label><button type="submit" class="btn primary">移動</button></div>
      <input type="range" class="slider" min="1" max="${total}" value="${now}" id="jumpR" aria-label="通し番号で移動"><p class="jump-where" id="jumpWhere"></p></form>`;

function mountJump(body, work, total) {
  const form = body.querySelector('.jump');
  if (!form) return;
  const number = form.querySelector('#jumpN'), range = form.querySelector('#jumpR'), where = form.querySelector('#jumpWhere');
  const clamp = (v) => Math.max(1, Math.min(total, Math.round(Number(v) || 1)));
  let gen = 0, timer = 0;
  const show = (n) => {
    range.style.setProperty('--p', `${(n - 1) / Math.max(1, total - 1) * 100}%`);
    const mine = ++gen;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const sid = await sectionForSerial(work, n);
        const it = (await loadSection(work, sid)).items.find(x => x.n === n);
        if (mine === gen && it) where.textContent = `${sectionLabel(work, sid)}　${it.ja}`;
      } catch (_) { if (mine === gen) where.textContent = ''; }
    }, 90);
  };
  range.addEventListener('input', () => { number.value = range.value; show(clamp(range.value)); });
  number.addEventListener('input', () => { if (number.value) { range.value = clamp(number.value); show(clamp(number.value)); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); moveTo(() => jumpToSerial(clamp(number.value))); });
  show(clamp(number.value));
}

// ============================================================
// しおり
// ============================================================
function bookmarkHtml(work, b) {
  const place = [b.n, sectionLabel(work, b.s), relativeTime(b.t)].filter(Boolean).join('・'); // 古いしおりには通し番号がない
  return `<div class="bm-item"><button type="button" data-n="${Number(b.n) || 0}" data-s="${escapeHtml(b.s)}" data-i="${Number(b.i) || 0}"><small>${escapeHtml(place)}</small><strong>${escapeHtml(b.ja)}</strong><em lang="en-GB">${escapeHtml(b.en)}</em></button>`
    + '<button type="button" class="icon-btn" data-del aria-label="しおりを外す"><svg><use href="#i-close"/></svg></button></div>';
}

function removeBookmark(work, el) {
  const { s, i, n } = el.querySelector('[data-n]').dataset;
  const mark = { s, i: Number(i), n: Number(n) };
  store.removeBookmark(work.id, mark);
  el.remove();
  // 本文に出ている印も消す
  const at = reader.sec?.items.findIndex(it => mark.n ? it.n === mark.n : reader.sec.id === s && it.i === mark.i) ?? -1;
  reader.rows[at]?.classList.remove('marked');
}

// ============================================================
// 作品の中をさがす（日本語・英語の両方。ひらがな／カタカナ、大文字／小文字は区別しない）
// ============================================================
const HIT_MAX = 80;

function mountFind(body, work) {
  const input = body.querySelector('#findQ'), out = body.querySelector('#findOut');
  let all = null, timer = 0, gen = 0;
  const search = async () => {
    const mine = ++gen, q = foldText(input.value.trim());
    if (!q) { out.innerHTML = ''; return; }
    if (!all) { out.innerHTML = '<p class="set-note">さがしています…</p>'; all = await allSentences(work); }
    if (mine !== gen) return;
    out.innerHTML = hitsHtml(work, all.filter(r => foldText(r.ja).includes(q) || foldText(r.en).includes(q)), q);
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 220); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) input.blur(); });
}

async function allSentences(work) {
  const secs = await Promise.all(work.sections.map(sid => loadSection(work, sid).catch(() => null)));
  return secs.filter(Boolean).flatMap(sec => sec.items.filter(it => !it.heading).map(it => ({ n: it.n, sid: sec.id, ja: it.ja, en: plainEnglish(it.en) })));
}

function hitsHtml(work, hits, q) {
  const more = hits.length > HIT_MAX ? `（はじめの${HIT_MAX}文を表示）` : '';
  return `<p class="set-note" role="status">${hits.length ? `${hits.length}文みつかりました${more}` : 'みつかりませんでした'}</p>`
    + hits.slice(0, HIT_MAX).map(r => `<button type="button" class="hit" data-n="${r.n}" data-s="${r.sid}"><small>${r.n}・${escapeHtml(sectionLabel(work, r.sid))}</small><strong>${excerpt(r.ja, q, 26)}</strong><em lang="en-GB">${excerpt(r.en, q, 48)}</em></button>`).join('');
}

// 見つけた語のまわりだけを切り出して印をつける
function excerpt(text, q, width) {
  const folded = foldText(text), at = folded.indexOf(q);
  if (at < 0 || folded.length !== text.length) return escapeHtml(text.length > width * 2 ? text.slice(0, width * 2) + '…' : text);
  const end = at + q.length, from = Math.max(0, at - width), to = Math.min(text.length, end + width);
  return `${from ? '…' : ''}${escapeHtml(text.slice(from, at))}<mark>${escapeHtml(text.slice(at, end))}</mark>${escapeHtml(text.slice(end, to))}${to < text.length ? '…' : ''}`;
}
