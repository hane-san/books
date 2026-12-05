// 本棚：続きから読むカード＋作品一覧
import { store } from './store.js';
import { relativeTime } from './ui.js';
import { catalog, getWork, numbering, sectionLabel, escapeHtml } from './data.js';
import { isWorkSaved, isStandalone } from './offline.js';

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

  // 作品一覧
  const items = await Promise.all(catalog.map(async (w) => {
    const num = await numbering(w);
    const pos = store.position(w.id);
    const pct = num.total ? Math.min(100, Math.round((pos?.n || 0) / num.total * 100)) : 0;
    const saved = await isWorkSaved(w);
    return `<li><button type="button" class="book" data-open="${w.id}">
      <span class="book-emoji">${escapeHtml(w.icon || '📖')}</span>
      <span>
        <span class="book-title">${escapeHtml(w.title)}</span>
        <span class="book-sub">${escapeHtml(w.enTitle || '')}${w.author ? ` ・ ${escapeHtml(w.author)}` : ''}</span>
        <span class="book-meta"><span class="book-bar"><i style="width:${pct}%"></i></span>${pos ? `${pct}%` : `${num.total}文`}</span>
      </span>
      <span>${saved ? '<span class="badge ok"><svg><use href="#i-offline"/></svg>保存済</span>' : ''}</span>
    </button></li>`;
  }));
  $('#bookList').innerHTML = items.join('');
  $('#libFoot').innerHTML = `${catalog.length} 作品（現在は動作確認用の仮収録）。<br>`
    + (isStandalone() ? '' : 'ホーム画面に追加すると全画面・オフラインで快適に読めます。');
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
