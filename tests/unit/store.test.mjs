import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// ブラウザの localStorage の代役
let saved;
globalThis.localStorage = {
  get length() { return saved.size; }, key: (i) => [...saved.keys()][i] ?? null,
  getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => { saved.set(k, String(v)); }, removeItem: (k) => { saved.delete(k); }
};
let store, copy = 0;
beforeEach(async () => { saved = new Map(); ({ store } = await import(`../../js/store.js?${copy++}`)); });

test('位置を戻って保存しても、「いちばん先まで読んだ所」は減らない', () => {
  store.setPosition('a', { s: '002', i: 1, n: 50 });
  store.setPosition('a', { s: '001', i: 1, n: 3 });
  assert.equal(store.position('a').n, 3);
  assert.equal(store.furthest('a'), 50);
});

test('しおりは通し番号で見分け、番号順に並び、もう一度で外れる', () => {
  assert.equal(store.toggleBookmark('a', { s: '002', i: 0, n: 40 }), true);
  assert.equal(store.toggleBookmark('a', { s: '001', i: 0, n: 2 }), true);
  assert.deepEqual(store.bookmarks('a').map(b => b.n), [2, 40]);
  assert.equal(store.toggleBookmark('a', { s: '009', i: 9, n: 40 }), false); // 章がずれても同じ文
  assert.deepEqual(store.bookmarks('a').map(b => b.n), [2]);
});

test('文の数を超える位置だけを直し、正しい記録には触らない', () => {
  const put = (id, pos, far) => { saved.set(`aozora:pos:${id}`, JSON.stringify(pos)); saved.set(`aozora:far:${id}`, JSON.stringify(far)); };
  put('ok', { n: 84 }, 84); put('far', { n: 40 }, 9000); put('both', { n: 4484 }, 4484);
  for (const id of ['ok', 'far', 'both', 'none']) store.repairPosition(id, 84);
  assert.deepEqual([store.position('ok').n, store.furthest('ok')], [84, 84]);
  assert.deepEqual([store.position('far').n, store.furthest('far')], [40, 40]);
  assert.deepEqual([store.position('both'), store.furthest('both')], [null, 0]);
  assert.deepEqual([store.position('none'), store.furthest('none')], [null, 0]);
});

test('引っ越し：書き出したものはそのまま戻り、ほかのサイトの保存は混ぜない', async () => {
  store.setPosition('a', { s: '001', i: 0, n: 7 });
  store.setSetting('theme', 'night');
  saved.set('other-app', '"x"');
  const text = store.exportAll(), was = [...saved].filter(([k]) => k !== 'other-app');
  saved = new Map();
  store.importAll(text);
  assert.deepEqual([...saved], was);
  // 再起動するまでは、いまの画面の位置で上書きしない
  store.setPosition('a', { s: '001', i: 0, n: 1 });
  assert.equal(store.position('a').n, 7);
});

test('引っ越し：書き出したものでなければ、1件も書き込まずに断る', () => {
  for (const text of ['', 'こんにちは', '{}', 'null', '{"a":1}', '{"aozora:pos:a":"{こわれている"}', '{"aozora:x":"1","aozora:y":{"z":1}}']) {
    assert.throws(() => store.importAll(text), undefined, text);
  }
  assert.equal(saved.size, 0);
});
