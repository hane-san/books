// E2E テストの土台：静的サーバー・ブラウザ・声の代役
// 画面は「使う人の操作」だけで動かし、アプリの内部関数は呼ばない（作り替えてもテストが生き残るように）
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import playwright from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

// クラウドの作業環境に入っている Chromium。なければ Playwright が入れたものを使う
const PREINSTALLED = '/opt/pw-browsers/chromium';
const engine = process.env.BROWSER || 'chromium';

export const devices = { iphone: 'iPhone 13', pixel: 'Pixel 7', desktop: 'Desktop Chrome' };

// 途中で止められる静的サーバー（止める＝圏外）
export async function startServer() {
  let down = false;
  const delays = []; // [{ re, ms }]
  const server = http.createServer(async (req, res) => {
    if (down) { req.socket.destroy(); return; }
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const slow = delays.find(d => d.re.test(url));
    if (slow) await new Promise(r => setTimeout(r, slow.ms));
    const file = path.join(ROOT, url.endsWith('/') ? `${url}index.html` : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(fs.readFileSync(file));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    goOffline() { down = true; server.closeAllConnections(); },
    goOnline() { down = false; },
    slow(re, ms) { delays.push({ re, ms }); },
    close() { server.closeAllConnections(); return new Promise(r => server.close(r)); }
  };
}

// 声の代役：何をどの声・速さで読んだかを window.__spoken に残し、すぐ読み終える
function fakeSpeech({ utteranceMs }) {
  const voices = [
    { name: 'Samantha', lang: 'en-US', voiceURI: 'samantha', localService: true, default: true },
    { name: 'Daniel', lang: 'en-GB', voiceURI: 'daniel', localService: true, default: false }
  ];
  window.__spoken = [];
  let queue = [], timer = 0;
  const synth = {
    speaking: false, pending: false, paused: false,
    getVoices: () => voices, addEventListener() {}, resume() {}, pause() {},
    speak(u) { queue.push(u); if (!synth.speaking) run(); },
    cancel() { clearTimeout(timer); const cut = [...queue]; queue = []; synth.speaking = false; cut.forEach(u => u.onerror?.({ error: 'interrupted' })); }
  };
  function run() {
    const u = queue[0];
    if (!u) { synth.speaking = false; return; }
    synth.speaking = true;
    if (u.text.trim()) window.__spoken.push({ text: u.text, voice: u.voice?.name, lang: u.lang, rate: u.rate });
    timer = setTimeout(() => {
      u.onstart?.({});
      timer = setTimeout(() => { queue.shift(); synth.speaking = false; u.onend?.({}); if (queue.length && !synth.speaking) run(); }, u.text.trim() ? utteranceMs : 0);
    }, 0);
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; this.rate = 1; this.lang = ''; this.voice = null; } };
}

export async function launch() {
  return playwright[engine].launch(engine === 'chromium' && fs.existsSync(PREINSTALLED) ? { executablePath: PREINSTALLED } : {});
}

// 1テスト＝1つのまっさらな端末。storage は localStorage の初期値（'aozora:' は省く）
export async function openApp(browser, server, { device = 'iphone', hash = '', storage = {}, serviceWorkers = 'block', utteranceMs = 30 } = {}) {
  const { defaultBrowserType: _, ...profile } = playwright.devices[devices[device]];
  const context = await browser.newContext({ ...profile, serviceWorkers, locale: 'ja-JP' });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  context.setDefaultTimeout(engine === 'chromium' ? 8000 : 20000); // 失敗が早く分かる長さ。WebKit は CI の機械では描画が遅いので長め
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(fakeSpeech, { utteranceMs });
  await page.addInitScript((init) => {
    if (sessionStorage.seeded) return; // 再読み込みでは、前回の端末の中身をそのまま使う
    sessionStorage.seeded = '1';
    for (const [k, v] of Object.entries(init)) localStorage.setItem(`aozora:${k}`, JSON.stringify(v));
  }, { ...storage, settings: { seenHelp: true, autoOffline: false, ...storage.settings } });
  await page.goto(server.url + hash);

  const app = {
    page, context, errors,
    stored: (key) => page.evaluate(k => JSON.parse(localStorage.getItem(`aozora:${k}`)), key),
    go: (h) => page.evaluate(x => { location.hash = x; }, h),
    // 画面を送る（スマホの WebKit にはホイールの操作がないので、画面の側から動かす）
    scroll: (dy) => engine === 'chromium' ? page.mouse.wheel(0, dy) : page.evaluate(y => scrollBy(0, y), dy),
    // 上下のバーは下へ読み進めると隠れる。使う人と同じように、少し上へ戻して出してから押す
    async showBars() {
      while (await page.evaluate(() => document.body.classList.contains('bars-hidden'))) { await app.scroll(-40); await page.waitForTimeout(50); }
    },
    async act(name) { await app.showBars(); await page.locator(`[data-act="${name}"]:visible`).first().click(); },
    row: (n) => page.locator('.row:not(.heading)', { has: page.locator('.no b', { hasText: new RegExp(`^${n}$`) }) }),
    serialOfLastRow: async () => Number(await page.locator('.row:not(.heading) .no b').last().textContent()),
    // 右上の通し番号「120 / 4990」の左側
    serial: async () => Number((await page.locator('#tbPos b').textContent()) || 0),
    waitSerial: (test) => page.waitForFunction(({ src }) => {
      const n = Number(document.querySelector('#tbPos b')?.textContent);
      return n && new Function('n', `return ${src}`)(n);
    }, { src: test }),
    waitRows: () => page.locator('#page .row').first().waitFor(),
    sheet: () => page.locator('#sheet.show'),
    toast: (text) => page.locator('#toast.show', { hasText: text }).waitFor(),
    spoken: () => page.evaluate(() => window.__spoken),
    // 位置の保存（0.3秒まとめ）と、ページを開いた直後の「上へ戻す」（0.4秒）が落ち着くまで
    settle: () => page.waitForTimeout(700),
    // 指の長押し（Playwright の tap には長さがないので、ポインターの出来事を直に送る）
    async longPress(locator) {
      const box = await locator.boundingBox();
      const at = { clientX: box.x + 30, clientY: box.y + box.height / 2, pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true };
      await locator.dispatchEvent('pointerdown', at);
      await app.sheet().waitFor();
      await locator.dispatchEvent('pointerup', at);
    },
    async close() {
      await context.close();
      assert.deepEqual(errors, [], '画面で JavaScript のエラーが起きた');
    }
  };
  return app;
}
