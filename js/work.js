// 作品紹介（扉）：棚やおすすめの本を押すと下から出る。あらすじ・長さ・読みはじめるボタン
import { store } from './store.js';
import { toast } from './ui.js';
import { catalog, picks, getWork, escapeHtml, minutesLabel, remainingLabel, progressOf } from './data.js';
import { isWorkSaved, saveWork, removeWork } from './offline.js';
import { coverHtml } from './covers.js';
import { openSheet } from './sheets.js';

const whyOf = (id) => (picks?.groups || []).flatMap(g => g.items).find(it => it.id === id)?.why || '';

export async function openWorkSheet(id) {
  const w = getWork(id);
  if (!w) return;
  const p = await progressOf(w);
  const saved = await isWorkSaved(w);
  const started = p.far >= 2;
  const why = whyOf(w.id);
  const others = catalog.filter(x => x.author === w.author && x.id !== w.id);
  const first = w.sections[0];
  const origin = [w.orig ? `原題 ${w.orig}` : '', w.year ? `${w.year}年` : ''].filter(Boolean).join('・');

  openSheet('作品紹介', `
    <div class="work-top">${coverHtml(w, 'l')}<div>
      <h3>${escapeHtml(w.title)}</h3>${w.enTitle ? `<p class="en" lang="en-GB">${escapeHtml(w.enTitle)}</p>` : ''}
      <p class="who">${escapeHtml(w.author || '')}${w.translator ? `<br>${escapeHtml(w.translator)} 訳` : ''}</p></div></div>
    <div class="work-facts"><div><b>${escapeHtml(minutesLabel(w).replace(/^約/, '')) || '—'}</b><span>読む目安</span></div><div><b>${p.total}</b><span>文</span></div><div><b>${w.sections.length}</b><span>ページ</span></div></div>
    ${w.start || w.mood?.length ? `<div class="work-tags">${w.start ? '<span class="tag start">はじめの一冊</span>' : ''}${(w.mood || []).map(m => `<span class="tag">${escapeHtml(m)}</span>`).join('')}</div>` : ''}
    ${w.blurb ? `<p class="work-text">${escapeHtml(w.blurb)}</p>` : ''}
    ${why ? `<div class="work-why"><b>おすすめの理由</b>${escapeHtml(why)}</div>` : ''}
    <div class="work-go">
      <button type="button" class="btn primary wide" data-open="${w.id}">${started && !p.done ? `続きを読む（${p.pct}%・残り${remainingLabel(w, p.n, p.total)}）` : p.done ? 'もう一度ひらく' : '読みはじめる'}</button>
      <div class="row">${started ? `<button type="button" class="link-btn" data-open="${w.id}" data-from="${first}">最初から読む</button>` : ''}<button type="button" class="link-btn" data-save>${saved ? '端末から消す' : '端末に保存する'}</button></div>
    </div>
    ${others.length ? `<div class="work-more"><h4>${escapeHtml(w.author)}のほかの作品</h4><div class="reading-row">${others.map(o => `<button type="button" class="reading-item" data-work="${o.id}" aria-label="${escapeHtml(o.title)}">${coverHtml(o)}</button>`).join('')}</div></div>` : ''}
    <p class="work-credit">${origin ? `${escapeHtml(origin)}<br>` : ''}日本語は${w.aozora ? `<a href="${escapeHtml(w.aozora)}" target="_blank" rel="noopener">青空文庫</a>` : '青空文庫'}、英語はこのアプリ用の訳です。</p>
  `, {
    onMount(body) {
      body.querySelector('[data-save]').addEventListener('click', async (e) => {
        const b = e.currentTarget;
        if (await isWorkSaved(w)) {
          await removeWork(w);
          b.textContent = '端末に保存する';
          toast('端末から消しました（読書位置としおりは残ります）');
          return;
        }
        b.disabled = true;
        const r = await saveWork(w, (d, t) => { b.textContent = `保存中 ${d}/${t}`; });
        b.disabled = false;
        b.textContent = r.ok ? '端末から消す' : 'もう一度保存する';
        toast(r.ok ? '端末に保存しました。圏外でも読めます' : r.reason || `${r.failed}件保存できませんでした。電波の良い所でもう一度お試しください`);
      });
    }
  });
}
