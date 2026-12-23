// メモ・シート・設定：「戻る」で本まで閉じない、設定は残る
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openApp, startServer } from '../helpers/app.mjs';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser.close(); await server.close(); });

test('端末の「戻る」は、メモ → 本棚の順に閉じる', async () => {
  const app = await openApp(browser, server, { device: 'pixel' });
  const { page } = app;
  await page.locator('#shelfList .book').first().waitFor();
  await app.go('#/read/melos');
  await app.waitRows();
  await app.act('memo');
  await page.locator('#memo.open').waitFor();
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector('#memo').classList.contains('open'));
  assert.ok(await page.locator('#reader').isVisible(), '本は開いたまま');
  await page.goBack();
  await page.locator('#library').waitFor();
  await app.close();
});

test('シートを×で閉じたあと、「戻る」1回で本棚へ帰れる', async () => {
  const app = await openApp(browser, server);
  const { page } = app;
  await page.locator('#shelfList .book').first().waitFor();
  await app.go('#/read/melos');
  await app.waitRows();
  await app.act('settings');
  await app.sheet().waitFor();
  await app.act('sheet-close');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  await page.waitForTimeout(200);
  await page.goBack();
  await page.locator('#library').waitFor();
  await app.close();
});

test('メモは、まだ登場していない項目を隠し、設定で出せる', async () => {
  const app = await openApp(browser, server, { hash: '#/read/chekhov-sleepy', device: 'desktop' });
  const { page } = app;
  await app.waitRows();
  await page.keyboard.press('m');
  await page.locator('#memo .memo-locked').waitFor();
  const hidden = await page.locator('#memo .memo-item').count();
  await page.keyboard.press('Escape');
  await page.keyboard.press(',');
  await app.sheet().getByRole('tab', { name: 'その他' }).click();
  await app.sheet().getByRole('switch', { name: 'メモのネタバレ防止' }).click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('m');
  await page.waitForFunction(n => document.querySelectorAll('#memo .memo-item').length > n, hidden);
  assert.equal(await page.locator('#memo .memo-locked').count(), 0);
  await app.close();
});

test('見た目の設定はその場で効き、開き直しても残る', async () => {
  const app = await openApp(browser, server, { hash: '#/read/melos' });
  const { page } = app;
  const look = () => page.evaluate(() => {
    const d = document.documentElement;
    return { theme: d.dataset.theme, font: d.dataset.font || '', scale: d.style.getPropertyValue('--scale'), size: parseFloat(getComputedStyle(document.querySelector('.cell.ja .tx')).fontSize) };
  });
  await app.waitRows();
  const was = await look();
  await app.act('settings');
  await app.sheet().getByRole('button', { name: '夜' }).click();
  await app.sheet().getByRole('button', { name: 'ゴシック' }).click();
  await page.locator('#setScale').fill('1.3');
  const now = await look();
  assert.deepEqual([now.theme, now.font, now.scale], ['night', 'sans', '1.3']);
  assert.ok(now.size > was.size * 1.25);
  await page.reload();
  await app.waitRows();
  assert.deepEqual(await look(), now);
  await app.close();
});

test('端末の引っ越し：書き出したものを読み込むと、位置・しおり・設定が移る', async () => {
  const storage = {
    settings: { theme: 'sage' }, lastWork: 'melos',
    'pos:melos': { s: '002', i: 0, f: 0, n: 60, t: 5 }, 'far:melos': 80,
    'bm:melos': [{ s: '001', i: 0, n: 1, ja: 'メロスは激怒した。', en: 'Melos was furious.', t: 5 }]
  };
  const open = async (app) => { await app.page.locator('#library').waitFor(); await app.act('settings'); await app.sheet().getByRole('tab', { name: 'その他' }).click(); };
  const old = await openApp(browser, server, { storage: { ...storage, settings: { ...storage.settings, autoOpenLast: false } } });
  await old.page.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.__copied = t; }; });
  await open(old);
  await old.sheet().getByRole('button', { name: '書出' }).click();
  await old.toast('引っ越しデータをコピーしました');
  const text = await old.page.evaluate(() => window.__copied);
  await old.close();

  const fresh = await openApp(browser, server);
  let answer = '{"a":1}';
  fresh.page.on('dialog', d => d.accept(answer));
  await open(fresh);
  await fresh.sheet().getByRole('button', { name: '読込' }).click();
  await fresh.toast('読み込めませんでした'); // 関係のない文字を貼ったとき
  answer = text;
  const reloaded = fresh.page.waitForEvent('load');
  await fresh.sheet().getByRole('button', { name: '読込' }).click();
  await reloaded;
  await fresh.page.locator('#resumeCard .resume-where', { hasText: '60 / 469' }).waitFor();
  assert.equal(await fresh.page.evaluate(() => document.documentElement.dataset.theme), 'sage');
  assert.equal((await fresh.stored('bm:melos')).length, 1);
  await fresh.close();
});

test('読書中に引っ越しデータを読み込んでも、いまの画面の位置で上書きされない', async () => {
  const app = await openApp(browser, server, { hash: '#/read/melos', storage: { 'pos:melos': { s: '001', i: 0, f: 0, n: 1, t: 1 } } });
  await app.waitRows();
  app.page.on('dialog', d => d.accept(JSON.stringify({ 'aozora:pos:melos': JSON.stringify({ s: '002', i: 0, f: 0, n: 60, t: 5 }) })));
  await app.act('settings');
  await app.sheet().getByRole('tab', { name: 'その他' }).click();
  await app.sheet().getByRole('button', { name: '読込' }).click();
  await app.page.waitForEvent('load');
  await app.waitSerial('n === 60');
  await app.close();
});
