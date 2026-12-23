// 読み上げ：イギリス英語の声で、押した文を、続けて
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openApp, startServer } from '../helpers/app.mjs';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser.close(); await server.close(); });

const english = (app, n) => app.row(n).locator('.cell.en .tx').textContent();
const waitSpoken = (app, count) => app.page.waitForFunction(c => window.__spoken.length >= c, count);
const joined = async (app) => (await app.spoken()).map(s => s.text).join(' ').replace(/\s+/g, ' ');

test('日本語・英語どちらを押しても、その文の英語をイギリス英語で読む', async () => {
  const app = await openApp(browser, server, { hash: '#/read/chekhov-oysters', utteranceMs: 20 });
  await app.waitRows();
  await app.settle();
  await app.row(1).locator('.cell.ja .tx').tap();
  await waitSpoken(app, 1);
  await app.page.waitForFunction(() => !document.querySelector('.row.playing'));
  assert.equal(await joined(app), (await english(app, 1)).replace(/\s+/g, ' ').trim());
  for (const s of await app.spoken()) assert.deepEqual([s.voice, s.lang, s.rate], ['Daniel', 'en-GB', 0.9]);
  await app.close();
});

test('読んでいる文をもう一度押すと止まる', async () => {
  const app = await openApp(browser, server, { hash: '#/read/chekhov-oysters', utteranceMs: 60000 });
  const { page } = app;
  await app.waitRows();
  await app.settle();
  await app.row(2).locator('.cell.en .tx').tap();
  await page.locator('.row.playing').waitFor();
  await app.row(2).locator('.cell.en .tx').tap();
  await page.waitForFunction(() => !document.querySelector('.row.playing') && !speechSynthesis.speaking);
  await app.close();
});

test('▶ は続けて読み、ページもまたぐ', async () => {
  const app = await openApp(browser, server, { hash: '#/read/chekhov-oysters', utteranceMs: 5 });
  await app.waitRows();
  const last = await app.serialOfLastRow();
  await app.go(`#/read/chekhov-oysters/001/${last - 2}`);
  await app.waitSerial(`n === ${last - 1}`);
  const ending = [await english(app, last - 1), await english(app, last)];
  await app.settle();
  await app.act('play');
  await app.waitSerial(`n > ${last + 1}`); // 次のページの2文目まで、画面もついてくる
  const opening = await english(app, last + 1);
  await app.act('play');
  assert.ok((await joined(app)).startsWith([...ending, opening].map(t => t.trim()).join(' ')), '前のページの終わりから次のページの頭へ、飛ばさず読む');
  await app.close();
});

test('本の終わりまで読むと、止まって知らせる', async () => {
  const app = await openApp(browser, server, { hash: '#/read/kafka-messenger/001/28', utteranceMs: 5 });
  await app.waitSerial('n === 29');
  await app.settle();
  await app.act('play');
  await app.toast('最後まで読み上げました');
  assert.equal(await app.page.locator('.row.playing').count(), 0);
  assert.ok((await joined(app)).endsWith((await english(app, 30)).trim()));
  await app.close();
});

test('長押しの「ゆっくり」は遅い速さで1文だけ', async () => {
  const app = await openApp(browser, server, { hash: '#/read/chekhov-oysters' });
  await app.waitRows();
  await app.settle();
  await app.longPress(app.row(2));
  await app.sheet().getByText('ゆっくり読み上げ').click();
  await waitSpoken(app, 1);
  await app.page.waitForTimeout(800);
  assert.equal(await joined(app), (await english(app, 2)).trim());
  assert.equal((await app.spoken())[0].rate, 0.65);
  await app.close();
});

test('追従は、スクロールして止めた文を読む', async () => {
  const app = await openApp(browser, server, { hash: '#/read/melos', storage: { settings: { follow: true } } });
  const { page } = app;
  await app.waitRows();
  await app.settle();
  assert.equal((await app.spoken()).length, 0, '開いただけでは鳴らない');
  await page.mouse.wheel(0, 1200);
  await waitSpoken(app, 1);
  const spoken = (await app.spoken())[0].text;
  assert.ok((await english(app, await app.serial())).includes(spoken.slice(0, 20)));
  await app.close();
});
