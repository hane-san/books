// 文を長押し（PC は右クリック）したときのメニュー：しおり・コピー・ゆっくり再生
import { store } from './store.js';
import { speech } from './speech.js';
import { toast, copyText } from './ui.js';
import { escapeHtml, plainEnglish } from './text.js';
import { sectionLabel } from './data.js';
import { openSheet, closeSheet } from './sheet.js';
import { reader, toggleBookmark } from './reader.js';
import { playIndex } from './playback.js';

export function openRowMenu(idx) {
  const item = reader.sec?.items[idx];
  if (!item || item.heading) return;
  const en = plainEnglish(item.en);
  const marked = store.bookmarks(reader.work.id).some(b => b.n ? b.n === item.n : b.s === reader.sec.id && b.i === idx);
  const copy = async (text, name) => toast(await copyText(text) ? `${name}をコピーしました` : 'コピーできませんでした');
  const actions = [
    ['i-bookmark', marked ? 'しおりを外す' : 'しおりを挟む', () => toggleBookmark(idx)],
    ['i-flow', 'ここから続けて読み上げ', () => playIndex(idx, { flow: true })],
    ['i-slow', 'ゆっくり読み上げ', () => playIndex(idx, { flow: false, rate: Math.max(0.55, store.settings().rate - 0.25) })],
    ['i-copy', '英文をコピー', () => copy(en, '英文')],
    ['i-copy', '和文をコピー', () => copy(item.ja, '和文')]
  ];
  openSheet(`通し番号 ${item.n}`, `
    <div class="act-preview"><small>${escapeHtml(sectionLabel(reader.work, reader.sec.id))}・${item.k}/${reader.sec.count}</small><p>${escapeHtml(item.ja)}</p><p class="en" lang="en-GB">${escapeHtml(en)}</p></div>
    <div class="act-list">${actions.map(([icon, label], k) => `<button type="button" data-k="${k}"><svg><use href="#${icon}"/></svg>${label}</button>`).join('')}</div>
  `, {
    onMount(body) {
      body.addEventListener('click', (e) => {
        const k = e.target.closest('[data-k]')?.dataset.k;
        if (!k) return;
        speech.unlock();
        closeSheet();
        actions[k][2]();
      });
    }
  });
}
