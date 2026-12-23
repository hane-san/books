// 本棚：さがす・しぼる・全作品が開く
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openApp, startServer } from '../helpers/app.mjs';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser.close(); await server.close(); });

test('作者・かな・英語で作品をさがし、条件をはずせる', async () => {
  const app = await openApp(browser, server);
  const { page } = app;
  const titles = () => page.locator('#shelfList .book-title').allTextContents();
  const search = async (q) => { await page.fill('#libSearch', q); await page.waitForTimeout(350); return titles(); };
  await page.locator('#shelfList .book').first().waitFor();
  const shelf = await titles();
  assert.deepEqual(await search('めろす'), await search('メロス'));
  assert.equal((await search('めろす')).length, 1);
  assert.equal((await search('Kafka')).length, 5);
  assert.equal((await search('カフカ 断食')).length, 1);
  assert.equal((await search('ありえない題名')).length, 0);
  await app.act('clear-filter');
  await page.waitForTimeout(200);
  assert.deepEqual(await titles(), shelf);
  await app.close();
});

test('読む時間・「まだ読んでいない」でしぼれる', async () => {
  const app = await openApp(browser, server, { storage: { 'pos:melos': { s: '002', i: 0, f: 0, n: 60, t: 1 }, 'far:melos': 60, 'far:kokoro': 5031 } });
  const { page } = app;
  const count = () => page.locator('#shelfList .result-head').textContent().then(t => Number(t.match(/\d+/)?.[0] || 0));
  await page.locator('#shelfList .book').first().waitFor();
  const total = Number((await page.locator('#shelfTotal').textContent()).match(/\d+/)[0]);
  let sum = 0;
  for (const t of await page.locator('.time-row button').all()) { await t.click(); await page.waitForTimeout(120); sum += await count(); await t.click(); }
  assert.equal(sum, total, '時間の4区分で、漏れも重なりもない');
  await page.getByRole('button', { name: 'まだ読んでいない' }).click();
  await page.waitForTimeout(120);
  assert.equal(await count(), total - 2);
  await app.close();
});

test('全作品の最初と最後のページが、番号の抜けなく開く', async () => {
  const app = await openApp(browser, server, { device: 'pixel' });
  const { page } = app;
  await page.locator('#shelfList .book').first().waitFor();
  const works = await page.evaluate(() => window.BOOKS_CATALOG.map(w => ({ id: w.id, last: w.sections.at(-1), total: window.BOOKS_INDEX.works[w.id].total })));
  for (const w of works) {
    for (const [sid, edge] of [[null, 1], [w.last, w.total]]) {
      await app.go(`#/read/${w.id}${sid ? `/${sid}` : ''}`);
      await page.waitForFunction(({ total }) => document.querySelector('#tbPos')?.textContent.endsWith(`/ ${total}`) && document.querySelector('#page .row'), w);
      if (!sid) await page.locator('.title-page').waitFor(); else await page.locator('.the-end').waitFor();
      const ns = await page.locator('.row:not(.heading) .no b').allTextContents();
      assert.equal(Number(sid ? ns.at(-1) : ns[0]), edge, `${w.id} ${sid || '最初'}`);
    }
  }
  await app.close();
});
