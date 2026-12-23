// 読む流れ：開く・進む・続きから・しおり・目次・検索
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, openApp, startServer } from '../helpers/app.mjs';

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser.close(); await server.close(); });

test('本棚から本を開き、途中まで読んで戻ると、同じ文から続けられる', async () => {
  const app = await openApp(browser, server);
  const { page } = app;
  await page.locator('#shelfList .book', { hasText: 'かき' }).first().click();
  await app.sheet().getByRole('button', { name: '読みはじめる' }).click();
  await app.waitRows();
  await app.settle();
  assert.equal(await app.serial(), 1);

  await page.mouse.wheel(0, 2500);
  await app.waitSerial('n > 8');
  await app.showBars();
  await app.settle();
  const at = await app.serial();

  await app.act('library');
  await page.locator('#resumeCard').getByText('続きから読む').waitFor();
  assert.match(await page.locator('#resumeCard .resume-where').textContent(), new RegExp(`${at} / 123`));

  await page.locator('#resumeCard .btn', { hasText: '続きを読む' }).click();
  await app.waitSerial(`n === ${at}`);
  await app.toast('前回の続きから');

  // 開き直すと、本棚を通らずその文が出る
  await page.goto(server.url);
  await page.reload();
  await app.waitSerial(`n === ${at}`);
  await app.close();
});

test('次のページ・前のページで通し番号が途切れず、次のページは頭から始まる', async () => {
  const app = await openApp(browser, server, { hash: '#/read/chekhov-oysters' });
  const { page } = app;
  const numbers = () => page.locator('.row:not(.heading) .no b').allTextContents().then(a => a.map(Number));
  await app.waitRows();
  const first = await numbers();
  assert.equal(first[0], 1);
  await page.locator('.sec-nav.next').click();
  await app.waitSerial(`n === ${first.at(-1) + 1}`);
  await app.settle();
  assert.equal(await page.evaluate(() => scrollY), 0);
  assert.equal((await numbers())[0], first.at(-1) + 1);
  await page.locator('.sec-prev').click();
  await app.waitSerial(`n <= ${first.at(-1)}`);
  assert.deepEqual(await numbers(), first);
  await app.close();
});

test('最後のページを読み終えると読了になり、次の一冊が出る', async () => {
  const app = await openApp(browser, server, { hash: '#/read/kafka-messenger', device: 'pixel' });
  const { page } = app;
  await app.waitRows();
  await app.settle();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await app.waitSerial('n === 30');
  await page.locator('.the-end .next-work').waitFor();
  await app.settle();
  await page.locator('.end-home').click();
  await page.locator('#resumeCard').getByText('読み終えた本').waitFor();
  await app.close();
});

test('章の区切り直しで章がずれても、通し番号で同じ文へ戻る', async () => {
  const app = await openApp(browser, server, {
    hash: '#/read/kokoro', storage: { 'pos:kokoro': { s: '001', i: 2, f: 0, n: 2000, t: 1 } }
  });
  await app.waitSerial('n === 2000');
  await app.close();
});

test('しおりを挟み、目次から戻り、外せる', async () => {
  const app = await openApp(browser, server, { hash: '#/read/chekhov-oysters' });
  const { page } = app;
  await app.waitRows();
  await app.settle();
  await app.longPress(app.row(3));
  await app.sheet().getByText('しおりを挟む').click();
  await app.toast('しおりを挟みました（3）');
  assert.match(await app.row(3).getAttribute('class'), /marked/);

  await page.locator('.sec-nav.next').click();
  await app.waitSerial('n > 10');
  await app.act('toc');
  await app.sheet().getByRole('tab', { name: 'しおり 1' }).click();
  await app.sheet().locator('.bm-item button').first().click();
  await app.waitSerial('n === 3');

  await app.act('toc');
  await app.sheet().getByRole('tab', { name: 'しおり 1' }).click();
  await app.sheet().getByRole('button', { name: 'しおりを外す' }).click();
  assert.equal(await app.sheet().locator('.bm-item').count(), 0);
  assert.doesNotMatch(await app.row(3).getAttribute('class'), /marked/);
  await app.close();
});

test('通し番号のない昔のしおりも、おかしな文字を出さずに使える', async () => {
  const app = await openApp(browser, server, {
    hash: '#/read/chekhov-oysters', storage: { 'bm:chekhov-oysters': [{ s: '002', i: 1, ja: '昔のしおり', en: 'An old bookmark', t: 1 }] }
  });
  await app.waitRows();
  await app.act('toc');
  await app.sheet().getByRole('tab', { name: /しおり/ }).click();
  assert.doesNotMatch(await app.sheet().locator('.bm-item').textContent(), /undefined/);
  await app.sheet().locator('.bm-item button').first().click();
  await app.waitSerial('n > 10');
  await app.close();
});

test('番号で移動し、「元の位置に戻る」で帰れる', async () => {
  const app = await openApp(browser, server, { hash: '#/read/kokoro' });
  const { page } = app;
  await app.waitRows();
  await app.settle();
  await app.act('jump');
  await page.fill('#jumpN', '3210');
  await page.locator('#jumpWhere', { hasText: /\S/ }).waitFor();
  await app.sheet().getByRole('button', { name: '移動' }).click();
  await app.waitSerial('n === 3210');
  await page.locator('#toast button', { hasText: '元の位置に戻る' }).click();
  await app.waitSerial('n === 1');
  await app.close();
});

test('作品の中を日本語・英語・かな違いで検索して、その文へ移れる', async () => {
  const app = await openApp(browser, server, { hash: '#/read/melos', device: 'desktop' });
  const { page } = app;
  await app.waitRows();
  await page.keyboard.press('/');
  const find = async (q) => { await page.fill('#findQ', q); await page.locator('#findOut [role=status]', { hasText: /みつかり/ }).waitFor(); await page.waitForTimeout(300); return page.locator('#findOut .hit').count(); };
  const kana = await find('せりぬんてぃうす');
  assert.ok(kana > 0);
  assert.equal(await find('セリヌンティウス'), kana);
  assert.ok(await find('SELINUNTIUS') > 0);
  assert.equal(await find('そんな言葉はないはず'), 0);
  await find('メロスは激怒した');
  await page.locator('#findOut .hit').first().click();
  await app.waitSerial('n === 1');
  await app.close();
});
