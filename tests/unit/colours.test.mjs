// 読みやすさ：文字色は地の色に対して 4.5:1 以上（WCAG AA）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverHtml } from '../../js/covers.js';
import { loadCatalog, read } from '../helpers/data.mjs';

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// theme.css の :root（紙）と、それを上書きする各テーマ
const themes = {};
for (const [, name = 'paper', body] of read('css/theme.css').matchAll(/:root(?:\[data-theme="(\w+)"\])? \{([\s\S]*?)\n\}/g)) {
  const own = Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(m => [m[1], m[2]]));
  themes[name] = { ...themes.paper, ...own };
}

test('5つのテーマがそろっている', () => {
  assert.deepEqual(Object.keys(themes).sort(), ['daylight', 'indigo', 'night', 'paper', 'sage']);
});

for (const [name, c] of Object.entries(themes)) {
  test(`${name}：本文・番号・注の文字が読める`, () => {
    const pairs = [
      ['--ink', '--cell-ja'], ['--ink-en', '--cell-en'], ['--ink', '--playing-bg'],
      ...['--ink', '--muted', '--faint'].flatMap(ink => ['--bg', '--card', '--cell-ja', '--cell-en', '--sheet-bg', '--memo-bg'].map(bg => [ink, bg])),
      ['--heading-ink', '--heading-bg'], ['--accent-ink', '--accent'], ['--bar-ink', '--bar-solid']
    ];
    for (const [ink, bg] of pairs) assert.ok(contrast(c[ink], c[bg]) >= 4.5, `${ink} ${c[ink]} / ${bg} ${c[bg]} = ${contrast(c[ink], c[bg]).toFixed(2)}`);
  });
}

test('表紙の白い題字が、全作品で読める', () => {
  for (const work of loadCatalog()) {
    const colour = coverHtml(work).match(/--c:(#[0-9a-f]{6})/)[1];
    assert.ok(contrast('#ffffff', colour) >= 4.5, `${work.author} ${colour}`);
  }
});
