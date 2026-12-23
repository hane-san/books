// 読書画面の1ページ分の HTML（扉・見出し・対訳の行・次へ・おわり）。ここは文字列を組むだけで、画面には触らない
import { catalog, shelves, minutesLabel, sectionLabel, sectionPreview, partFor, neighbourSection } from './data.js';
import { escapeHtml, plainEnglish } from './text.js';
import { coverHtml } from './covers.js';

// marks：この作品のしおり（通し番号で照合。通し番号のない古いしおりは章ID＋行index）
export function pageHtml({ work, sec, titles, marks }) {
  const next = neighbourSection(work, sec.id, 1);
  const markN = new Set(marks.map(b => b.n).filter(Boolean));
  const markI = new Set(marks.filter(b => !b.n && b.s === sec.id).map(b => b.i));
  const rows = sec.items.map(item => item.heading
    ? `<div class="row heading" data-i="${item.i}">${headingHtml(work, item, titles)}</div>`
    : rowHtml(item, sec, markN.has(item.n) || markI.has(item.i))).join('');
  return `
    ${headHtml(work, sec)}
    ${partHtml(work, sec)}
    ${sec.continues ? '<p class="para-cont">前のページから段落がつづいています</p>' : ''}
    <div class="rows${sec.hasParas ? ' has-paras' : ''}">${rows}</div>
    ${next ? nextHtml(work, next) : endHtml(work)}
  `;
}

export const LOADING_HTML = '<div class="loading">読み込み中…</div>';
export const LOAD_ERROR_HTML = '<div class="error" style="margin-top:40px">このページはまだ端末に保存されていません。<br>電波の良い場所でもう一度お試しください。<br><button type="button" class="btn" data-act="retry">もう一度読み込む</button></div>';

// 「神西清 訳」（日本の作品は空）
const translatorOf = (work) => work.translator ? `${escapeHtml(work.translator)} 訳` : '';

function rowHtml(item, sec, marked) {
  return `<div class="row${marked ? ' marked' : ''}${item.p ? ' para' : ''}" data-i="${item.i}">`
    + `<div class="cell ja" lang="ja"><span class="no"><b>${item.n}</b><small>${item.k}/${sec.count}</small></span><span class="tx">${escapeHtml(item.ja)}</span></div>`
    + `<div class="cell en" lang="en-GB"><span class="tx">${escapeHtml(plainEnglish(item.en))}</span></div></div>`;
}

// 章番号の見出し。章題（titles.js）のある作品は、番号を小さく添えて題を出す
function headingHtml(work, item, titles) {
  const ja = `${work.headingUnit ? '第' : ''}${escapeHtml(item.ja)}${work.headingUnit || ''}`;
  const en = `${work.headingEn || 'Chapter'} ${escapeHtml(plainEnglish(item.en))}`;
  const t = titles?.[String(Number(item.en))];
  if (!t) return `<div class="cell ja" lang="ja">${ja}</div><div class="cell en" lang="en-GB">${en}</div>`;
  const cell = (cls, lang, number, topic, title) =>
    `<div class="cell ${cls}" lang="${lang}"><span class="kicker">${number}</span>${topic ? `<span class="topic">${escapeHtml(topic)}</span>` : ''}<span>${escapeHtml(title)}</span></div>`;
  return cell('ja', 'ja', ja, t.topicJa, t.ja) + cell('en', 'en-GB', en, t.topicEn, t.en);
}

// 最初のページは作品の扉（題名・作者・長さ）、ほかのページは小さな見出し
function headHtml(work, sec) {
  const prev = neighbourSection(work, sec.id, -1);
  if (prev) {
    return `<div class="sec-head"><button type="button" class="sec-prev" data-act="prev-section" aria-label="前のページ（${escapeHtml(sectionLabel(work, prev))}）"><svg><use href="#i-back"/></svg>前へ</button>`
      + `<h2>${escapeHtml(sectionLabel(work, sec.id))}</h2><span>${sec.count ? `${sec.start}–${sec.start + sec.count - 1}` : ''}</span></div>`;
  }
  const facts = [minutesLabel(work), `${sec.total}文`, `${work.sections.length}ページ`].filter(Boolean).join('・');
  return `<header class="title-page">${coverHtml(work)}<div><h1>${escapeHtml(work.title)}</h1>${work.enTitle ? `<p class="en" lang="en-GB">${escapeHtml(work.enTitle)}</p>` : ''}
      <p class="who">${[escapeHtml(work.author), translatorOf(work)].filter(Boolean).join('　')}<br>${escapeHtml(facts)}</p></div></header>`;
}

function partHtml(work, sec) {
  const part = partFor(work, sec.id);
  if (part?.from !== sec.id) return '';
  return `<div class="part-band"><strong>${escapeHtml(part.ja)}</strong>${part.en ? `<span>${escapeHtml(part.en)}</span>` : ''}</div>`;
}

const nextHtml = (work, next) =>
  `<button type="button" class="sec-nav next" data-act="next-section"><span><small>次のページへ</small><strong>${escapeHtml(sectionLabel(work, next))}</strong><em>${escapeHtml(sectionPreview(work, next))}</em></span><svg><use href="#i-chevron"/></svg></button>`;

// 最後のページの下：おわりの印・出典・次に読む作品・本棚へ
function endHtml(work) {
  const origin = [work.orig ? `原題 ${work.orig}` : '', work.year ? `${work.year}年` : ''].filter(Boolean).join('・');
  const following = nextWorkAfter(work);
  return `<div class="the-end">
      <p class="end-mark">読了、おつかれさまでした</p>
      <p class="end-src">${escapeHtml(work.title)}　${escapeHtml(work.author)}${work.translator ? `（${translatorOf(work)}）` : ''}${origin ? `<br>${escapeHtml(origin)}` : ''}</p>
      ${following ? nextWorkHtml(following) : ''}
      <button type="button" class="btn end-home" data-act="library">本棚へ戻る</button>
    </div>`;
}
const nextWorkHtml = (work) =>
  `<div class="end-next"><h3>次の一冊</h3><button type="button" class="next-work" data-work="${escapeHtml(work.id)}">${coverHtml(work)}<span><strong>${escapeHtml(work.title)}</strong><small>${escapeHtml([work.author, minutesLabel(work)].filter(Boolean).join('・'))}</small>${work.blurb ? `<p>${escapeHtml(work.blurb)}</p>` : ''}</span></button></div>`;

// 本棚の並びで次の作品（畳んである棚は、その棚の中でだけ続ける）
function nextWorkAfter(work) {
  const order = shelves.map(sh => sh.id);
  const folded = new Set(shelves.filter(sh => sh.collapsed).map(sh => sh.id));
  const rank = (w) => { const r = order.indexOf(w.shelf); return r < 0 ? order.length : r; };
  const list = catalog
    .filter(w => folded.has(work.shelf) ? w.shelf === work.shelf : !folded.has(w.shelf))
    .sort((a, b) => rank(a) - rank(b)); // 並べ替えは安定なので、棚の中はカタログの順のまま
  return list[list.indexOf(work) + 1] || null;
}
