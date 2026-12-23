// 圏外：一度開いた作品は、サーバーに届かなくても読める
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openApp, startServer } from '../helpers/app.mjs';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser.close(); await server.close(); });

test('開いた作品は自動で保存され、圏外で開き直して最後まで読める', async () => {
  const app = await openApp(browser, server, { serviceWorkers: 'allow', storage: { settings: { autoOffline: true } } });
  const { page } = app;
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await app.go('#/read/chekhov-oysters');
  await app.waitRows();
  await app.toast('端末に保存（圏外でも読めます）');
  await app.settle();

  server.goOffline();
  await page.reload();
  await app.waitRows();
  while (await page.locator('.sec-nav.next').count()) {
    const n = await app.serial();
    await page.locator('.sec-nav.next').click();
    await app.waitSerial(`n > ${n}`);
  }
  await page.locator('.the-end').waitFor();

  // 保存していない作品は、壊れずに案内が出て、本棚へ戻れる
  await app.go('#/read/chekhov-marie');
  await page.locator('#page .error', { hasText: 'まだ端末に保存されていません' }).waitFor();
  assert.equal(await app.stored('pos:chekhov-marie'), null);

  server.goOnline();
  await page.getByRole('button', { name: 'もう一度読み込む' }).click();
  await app.waitSerial('n === 1');
  await app.close();
});
