// 読書位置を壊さない：読み込みに失敗しても、追い越されても、ほかの本の位置が混ざらない
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openApp, startServer } from '../helpers/app.mjs';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser.close(); await server.close(); });

test('開けなかった本に、直前まで読んでいた本の位置を書かない', async () => {
  const app = await openApp(browser, server, { hash: '#/read/kokoro/050/3' });
  const { page } = app;
  await app.waitSerial('n > 4000');
  await app.settle();
  await page.route('**/data/works/chekhov-marie/**', r => r.abort());
  await app.go('#/read/chekhov-marie');
  await page.locator('#page .error').waitFor();
  await page.mouse.wheel(0, 300);
  await app.settle();
  await app.go('#/');
  await page.locator('#resumeCard .btn').first().waitFor();
  assert.equal(await app.stored('pos:chekhov-marie'), null);
  assert.equal(await app.stored('far:chekhov-marie'), null);
  assert.ok((await app.stored('pos:kokoro')).n > 4000, '読んでいた本の位置は残る');
  await app.close();
});

test('遅れて届いた前の本が、いま開いている本を上書きしない', async (t) => {
  const slow = await startServer();
  t.after(() => slow.close());
  slow.slow(/works\/kokoro/, 900);
  const app = await openApp(browser, slow, { storage: { lastWork: '' } });
  const { page } = app;
  await page.locator('#shelfList .book').first().waitFor();
  await app.go('#/read/kokoro/050/3');
  await page.waitForTimeout(120);
  await app.go('#/');
  await page.waitForTimeout(120);
  await app.go('#/read/chekhov-marie');
  await app.waitRows();
  await page.waitForTimeout(1600);
  assert.equal(await page.locator('#tbWork').textContent(), 'マリ・デル');
  assert.equal(await app.serial(), 1);
  assert.match(await page.locator('#tbPos').textContent(), /\/ 84$/);
  assert.ok((await app.stored('pos:chekhov-marie')).n <= 84);
  assert.equal(await app.stored('pos:kokoro'), null);
  await app.close();
});

test('読み込み中に本棚へ戻ったら、あとから届いても本棚が動かない', async (t) => {
  const slow = await startServer();
  t.after(() => slow.close());
  slow.slow(/works\/kokoro\/050/, 700);
  const app = await openApp(browser, slow);
  const { page } = app;
  await page.locator('#shelfList .book').first().waitFor();
  await page.evaluate(() => scrollTo(0, 600));
  await app.go('#/read/kokoro/050/3');
  await page.waitForTimeout(150);
  await app.go('#/');
  await page.waitForTimeout(1300);
  assert.equal(await page.evaluate(() => scrollY), 600);
  await app.close();
});

test('次のページが読み込めなくても位置は動かず、電波が戻れば続きを読める', async () => {
  const app = await openApp(browser, server, { hash: '#/read/chekhov-oysters' });
  const { page } = app;
  await app.waitRows();
  await page.locator('.sec-nav.next').scrollIntoViewIfNeeded();
  await app.settle();
  const read = (await app.stored('pos:chekhov-oysters')).n;
  assert.ok(read > 1);
  let blocked = true;
  await page.route('**/data/works/chekhov-oysters/002.js', r => blocked ? r.abort() : r.continue());
  await page.locator('.sec-nav.next').click();
  await page.locator('#page .error').waitFor();
  await page.mouse.wheel(0, 200);
  await app.settle();
  assert.equal((await app.stored('pos:chekhov-oysters')).n, read);
  // エラーの画面からでも、目次で読めるページへ戻れる
  await app.act('toc');
  await app.sheet().locator('.toc-item').first().click();
  await app.waitSerial('n === 1');
  await page.locator('.sec-nav.next').click();
  await page.locator('#page .error').waitFor();
  blocked = false;
  await page.getByRole('button', { name: 'もう一度読み込む' }).click();
  await app.waitSerial(`n > ${read}`);
  await app.close();
});

test('読み込めなかった画面でキーを押しても壊れない', async () => {
  const app = await openApp(browser, server, { device: 'desktop' });
  const { page } = app;
  await page.route('**/data/works/**', r => r.abort());
  await app.go('#/read/chekhov-marie');
  await page.locator('#page .error').waitFor();
  for (const k of ['b', 'j', 'k', ' ', 'n', 'p', 'c', 'm', 'm', 't', 'Escape', ',', 'Escape']) await page.keyboard.press(k);
  await page.waitForTimeout(300);
  await app.close(); // エラーが1つでもあれば落ちる
});

test('以前の不具合で「読了」になってしまった本は、起動時に元へ戻る', async () => {
  const app = await openApp(browser, server, {
    storage: {
      'pos:chekhov-marie': { s: '050', i: 0, f: 0, n: 4484, t: 1 }, 'far:chekhov-marie': 4484, // 全84文の本
      'pos:chekhov-oysters': { s: '002', i: 3, f: 0, n: 40, t: 2 }, 'far:chekhov-oysters': 9000, // 位置は正しく、読了の印だけおかしい
      'pos:melos': { s: '002', i: 0, f: 0, n: 60, t: 3 }, 'far:melos': 80                       // 正しい記録
    }
  });
  const { page } = app;
  await page.locator('#shelfList .book').first().waitFor();
  assert.equal(await app.stored('pos:chekhov-marie'), null);
  assert.equal(await app.stored('far:chekhov-marie'), null);
  assert.equal(await app.stored('far:chekhov-oysters'), 40);
  assert.equal((await app.stored('pos:melos')).n, 60);
  assert.equal(await app.stored('far:melos'), 80);
  await app.close();
});
