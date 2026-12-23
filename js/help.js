// 使い方（はじめて本を開いたときと、設定の「使い方」から）
import { store } from './store.js';
import { platform } from './platform.js';
import { openSheet } from './sheet.js';

export function openHelp() {
  const mouse = platform.mouse;
  const k = (...keys) => keys.map(x => `<span class="kbd">${x}</span>`).join('');
  const li = (icon, title, text) => `<li><i><svg><use href="#${icon}"/></svg></i><span><b>${title}</b>${text}</span></li>`;
  const items = mouse ? [
    li('i-play', '文をクリック', '左右どちらでも、その文の英語をイギリス英語で読み上げ。もう一度で停止。ドラッグで文字を選んでコピー・辞書引きもできます。'),
    li('i-memo', '人物・用語のメモ', `二本指で左へスワイプ、または ${k('M')}。画面が広いと本文の右の余白に出ます。`),
    li('i-bookmark', '右クリック', 'しおり・コピー・ゆっくり読み上げ（Shift＋右クリックでブラウザのメニュー）。')
  ] : [
    li('i-sound', '文をタップ', '左右どちらでも、その文の英語をイギリス英語で読み上げ。もう一度タップで停止。'),
    li('i-memo', '左へはらう', '人物・用語のメモが右から出ます。日本語は見えたまま。右へはらうとしまえます。'),
    li('i-bookmark', '長押し', 'しおり・コピー・ゆっくり読み上げ。')
  ];
  openSheet('使い方', `
    <ul class="help-list">
      ${items.join('')}
      ${li('i-play', '下の中央の ▶', 'いま読んでいる所から、続けて読み上げ。ページもまたぎます。鳴っている間は、前後の文・速さ・連続の切り替えが出ます。')}
      ${li('i-follow', '追従', 'オンにすると、タップしなくても、スクロールして止めた位置（左端の金の印）の英語を読み上げ。')}
      ${li('i-toc', '目次', '通し番号のつまみで好きな所へ。しおりと、作品の中の検索もここ。')}
      ${li('i-offline', '続きから・圏外でも', '読んでいる位置は自動で保存。一度開いた作品は端末に残り、機内でも読めます。')}
    </ul>
    ${mouse || matchMedia('(any-hover: hover)').matches ? `
    <h3 class="help-h">キーボード</h3>
    <ul class="help-list keys">
      <li><b>${k('Space')}</b><span>再生／停止</span></li>
      <li><b>${k('J')}${k('K')}</b><span>次の文／前の文を読む（${k('Shift')}＋${k('↓')}${k('↑')} でも）</span></li>
      <li><b>${k('P')}${k('N')}</b><span>前のページ／次のページ</span></li>
      <li><b>${k('F')}${k('C')}</b><span>追従／連続の切り替え</span></li>
      <li><b>${k('B')}</b><span>いまの文にしおり</span></li>
      <li><b>${k('T')}${k('/')}</b><span>目次／作品の中をさがす</span></li>
      <li><b>${k(',')}${k('?')}</b><span>設定／この画面</span></li>
    </ul>` : ''}
    <button type="button" class="btn primary wide help-go" data-act="sheet-close">読みはじめる</button>
  `, { onClose: () => store.setSetting('seenHelp', true) });
}
