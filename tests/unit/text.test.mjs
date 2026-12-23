import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isHeading, escapeHtml, foldText, splitForSpeech } from '../../js/text.js';
import { allRows } from '../helpers/data.mjs';

test('見出し行は「漢数字だけ＋算用数字だけ」の行だけ', () => {
  assert.ok(isHeading('二十三', '23'));
  assert.ok(isHeading(' 一 ', '1'));
  for (const [ja, en] of [['一人', '1'], ['一', 'One'], ['', '1'], ['一', ''], [undefined, undefined]]) assert.ok(!isHeading(ja, en), `${ja} / ${en}`);
});

test('検索は、かな・全角半角・大文字小文字の違いを無視する', () => {
  assert.equal(foldText('セリヌンティウス'), foldText('せりぬんてぃうす'));
  assert.equal(foldText('ＡＢＣ１２'), 'abc12');
  assert.equal(foldText(null), '');
});

test('HTML に差し込む文字は、タグにも属性にもならない', () => {
  assert.equal(escapeHtml(`<a href="x" title='y'>&`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;');
  assert.equal(escapeHtml(undefined), '');
});

// 読み上げの分割：どの英文でも、単語は1つも落ちず、順番も変わらない。かたまりは長すぎない
for (const max of [220, 160]) {
  test(`読み上げ用の分割（${max}字）は、全作品の英文で単語を落とさない`, () => {
    const words = (t) => t.match(/[\p{L}\p{N}]+/gu) || [];
    for (const [, en] of allRows()) {
      const parts = splitForSpeech(en, max);
      assert.deepEqual(words(parts.join(' ')), words(en), en);
      for (const p of parts) assert.ok(p.length <= max || !/[.!?;:,—]\s/.test(p.slice(0, -1)), `区切れるのに長いまま: ${p}`);
    }
  });
}
