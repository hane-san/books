// 下から出るシート：目次・しおり・表示と音声の設定・長押しメニュー・使い方
// （片手の親指で届くよう、操作はすべて画面下側に集める）
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { toast, copyText, wakeLock, relativeTime } from './ui.js';
import { escapeHtml, plainEnglish, sectionLabel, sectionPreview, numbering, partFor, loadSection, sectionForSerial, foldText, catalog } from './data.js';
import { isWorkSaved, savedWorkIds, saveWork, removeWork, storageInfo } from './offline.js';
import { overlays } from './overlays.js';
import { platform, install } from './platform.js';
import { reader, showSection, jumpToSerial, playIndex, toggleBookmark, savePosition, serialAt } from './reader.js';

const $ = (s) => document.querySelector(s);
let onCloseFn = null;

// ============================================================
// シートの開閉
// ============================================================
let returnFocus = null;
const behind = () => ['#library', '#reader'].map(q => $(q));

// half：背の低いシート（後ろの本文を見ながら使う）／clear：背景を暗くしない
export function openSheet(title, html, { onClose, onMount, half = false, clear = false } = {}) {
  const wasOpen = sheetOpen();
  $('#sheetTitle').textContent = title;
  // 中身の入れ物を毎回作り直す（前に開いたシートのクリック処理が残って、2回動くのを防ぐ）
  const oldBody = $('#sheetBody'), body = oldBody.cloneNode(false);
  oldBody.replaceWith(body);
  body.innerHTML = html;
  body.scrollTop = 0;
  const sheet = $('#sheet'), back = $('#sheetBackdrop');
  sheet.hidden = false; back.hidden = false;
  setSheetStyle({ half, clear });
  requestAnimationFrame(() => { sheet.classList.add('show'); back.classList.add('show'); });
  if (onCloseFn && wasOpen) { const fn = onCloseFn; onCloseFn = null; fn(); }
  onCloseFn = onClose || null;
  if (!wasOpen) returnFocus = document.activeElement;
  behind().forEach(el => { el.inert = true; });   // 後ろの画面は、読み上げソフトにもキーボードにも触れさせない
  sheet.focus({ preventScroll: true });
  onMount?.(body);
  overlays.open('sheet', closeSheet); // Android の戻る・ブラウザの戻るで閉じる
}
function setSheetStyle({ half, clear }) {
  $('#sheet').classList.toggle('half', !!half);
  $('#sheetBackdrop').classList.toggle('clear', !!clear);
}
export function closeSheet({ fromHistory = false } = {}) {
  const sheet = $('#sheet'), back = $('#sheetBackdrop');
  if (!fromHistory) overlays.closed('sheet');
  behind().forEach(el => { el.inert = false; });
  if (sheet.hidden) return;
  sheet.classList.remove('show'); back.classList.remove('show');
  sheet.style.transform = '';
  setTimeout(() => { if (!sheet.classList.contains('show')) { sheet.hidden = true; back.hidden = true; } }, 280);
  if (returnFocus?.isConnected) returnFocus.focus?.({ preventScroll: true });
  returnFocus = null;
  const fn = onCloseFn; onCloseFn = null; fn?.();
}
export const sheetOpen = () => !$('#sheet').hidden && $('#sheet').classList.contains('show');

export function initSheets() {
  $('#sheetBackdrop').addEventListener('click', () => closeSheet());
  // つまみを下へドラッグして閉じる
  const grip = $('#sheetGrip'), sheet = $('#sheet');
  let y0 = null;
  grip.addEventListener('pointerdown', e => { y0 = e.clientY; sheet.classList.add('dragging'); grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointermove', e => { if (y0 != null) sheet.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
  const end = e => {
    if (y0 == null) return;
    const dy = e.clientY - y0; y0 = null;
    sheet.classList.remove('dragging');
    if (dy > 80) closeSheet(); else sheet.style.transform = '';
  };
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
}

// ============================================================
// 目次 ＋ しおり
// ============================================================
// 作品の出典（原題・訳者・青空文庫）。目次の最後に出す
function creditHtml(work) {
  const lines = [];
  if (work.author || work.authorEn) lines.push(`作：${escapeHtml(work.author || '')}${work.authorEn ? `（${escapeHtml(work.authorEn)}）` : ''}`);
  if (work.orig || work.year) lines.push(`原題：${work.orig ? `<span lang="ru">${escapeHtml(work.orig)}</span>` : ''}${work.year ? `（${escapeHtml(String(work.year))}）` : ''}`);
  if (work.translator) lines.push(`日本語訳：${escapeHtml(work.translator)}`);
  lines.push(`英語：このアプリ用の訳（British English）`);
  lines.push(work.aozora
    ? `底本：<a href="${escapeHtml(work.aozora)}" target="_blank" rel="noopener">青空文庫の図書カード</a>`
    : '底本：青空文庫');
  return `<div class="toc-credit">${lines.map(l => `<p>${l}</p>`).join('')}</div>`;
}

const tabsHtml = (defs, cur) => `<div class="tabs" role="tablist">${defs.map(([id, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === cur}">${label}</button>`).join('')}</div>`;
function switchTab(body, id) {
  body.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
  body.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== id; });
  body.scrollTop = 0;
}

// 目次・しおり・検索から本文へ。移ったあと「元の位置に戻る」を出す
async function moveTo(go) {
  const back = { s: reader.sec.id, ...reader.anchor };
  closeSheet();
  await go();
  savePosition();
  toast('移動しました', {
    action: '元の位置に戻る',
    onAction: async () => { await showSection(back.s, { i: back.idx, f: back.f }); savePosition(); }
  });
}

// jump：上バーの通し番号から開いたとき（番号の移動欄が見えるように、先頭のまま）
export async function openToc(tab = 'toc', { jump = false } = {}) {
  const work = reader.work;
  if (!work || !reader.sec) return;
  const num = await numbering(work);
  const far = store.furthest(work.id);
  const cur = reader.sec.id;
  const now = serialAt(reader.anchor.idx);

  let lastPart = null;
  const tocHtml = work.sections.map(sid => {
    const part = partFor(work, sid);
    const partHead = part && part !== lastPart ? `<div class="toc-part">${escapeHtml(part.ja)}${part.en ? `　<small>${escapeHtml(part.en)}</small>` : ''}</div>` : '';
    lastPart = part;
    const start = num.starts[sid], count = num.counts[sid] || 0, end = start + count - 1;
    const mark = sid === cur ? '<svg><use href="#i-play"/></svg>' : far >= end && count > 0 ? '<svg><use href="#i-check"/></svg>' : '';
    return `${partHead}<button type="button" class="toc-item${sid === cur ? ' current' : ''}" data-sid="${sid}"${sid === cur ? ' aria-current="true"' : ''}>`
      + `<span class="toc-mark">${mark}</span>`
      + `<div><strong>${escapeHtml(sectionLabel(work, sid, { withPart: false }))}</strong><span>${escapeHtml(sectionPreview(work, sid))}</span></div>`
      + `<span class="toc-range">${count ? `${start}–${end}` : ''}</span></button>`;
  }).join('');

  const marks = store.bookmarks(work.id);
  const bmHtml = marks.length
    ? marks.map(b => `<div class="bm-item"><button type="button" data-n="${b.n || ''}" data-s="${b.s}" data-i="${b.i}"><small>${b.n}・${escapeHtml(sectionLabel(work, b.s))}・${relativeTime(b.t)}</small><strong>${escapeHtml(b.ja)}</strong><em lang="en-GB">${escapeHtml(b.en)}</em></button><button type="button" class="icon-btn" data-bm-del="${b.s}:${b.i}:${b.n || ''}" aria-label="しおりを外す"><svg><use href="#i-close"/></svg></button></div>`).join('')
    : '<p class="empty">しおりはまだありません。<br>本文の文を長押しすると挟めます。</p>';

  const jumpHtml = num.total > 1 ? `<form class="jump"><div class="jump-top"><label>通し番号 <input type="number" inputmode="numeric" min="1" max="${num.total}" value="${now}" id="jumpN"> / ${num.total}</label><button type="submit" class="btn primary">移動</button></div>
      <input type="range" class="slider" min="1" max="${num.total}" value="${now}" id="jumpR" aria-label="通し番号で移動"><p class="jump-where" id="jumpWhere"></p></form>` : '';

  openSheet(work.title, `
    ${tabsHtml([['toc', '目次'], ['bm', `しおり${marks.length ? ` ${marks.length}` : ''}`], ['find', '検索']], tab)}
    <div data-pane="toc" ${tab === 'toc' ? '' : 'hidden'}>${jumpHtml}${tocHtml}${creditHtml(work)}</div>
    <div data-pane="bm" ${tab === 'bm' ? '' : 'hidden'}>${bmHtml}</div>
    <div data-pane="find" ${tab === 'find' ? '' : 'hidden'}><label class="search"><svg><use href="#i-search"/></svg><input type="search" id="findQ" placeholder="この作品の日本語・英語をさがす" autocomplete="off" enterkeyhint="search" aria-label="この作品の中をさがす"></label><div id="findOut"></div></div>
  `, {
    onMount(body) {
      mountJump(body, work, num);
      mountFind(body, work);
      const curEl = body.querySelector('.toc-item.current');
      // いまの章が下のほうなら、そこまで送っておく（上のほうなら番号の移動欄も見えるように先頭のまま）
      if (!jump && tab === 'toc' && curEl && curEl.offsetTop > body.clientHeight * 0.8) body.scrollTop = curEl.offsetTop - body.clientHeight * 0.4;
      body.addEventListener('click', async (e) => {
        const tabBtn = e.target.closest('[data-tab]');
        if (tabBtn) { switchTab(body, tabBtn.dataset.tab); if (tabBtn.dataset.tab === 'find') body.querySelector('#findQ').focus({ preventScroll: true }); return; }
        const del = e.target.closest('[data-bm-del]');
        if (del) {
          const [s, i, n] = del.dataset.bmDel.split(':');
          store.removeBookmark(work.id, { s, i: Number(i), n: Number(n) || 0 });
          del.closest('.bm-item').remove();
          const j = reader.sec?.items.findIndex(it => n ? it.n === Number(n) : (reader.sec.id === s && it.i === Number(i)));
          if (j >= 0) reader.rows[j]?.classList.remove('marked');
          return;
        }
        const item = e.target.closest('.toc-item');
        if (item) { moveTo(() => showSection(item.dataset.sid, { i: 0 })); return; }
        const to = e.target.closest('[data-n]');
        if (to) moveTo(() => jumpToSerial(Number(to.dataset.n) || 0, { s: to.dataset.s || null, i: Number(to.dataset.i) || 0 }));
      });
    }
  });
}

// 通し番号で移動：つまみを動かすと、その文の書き出しが見える
function mountJump(body, work, num) {
  const form = body.querySelector('.jump');
  if (!form) return;
  const N = form.querySelector('#jumpN'), R = form.querySelector('#jumpR'), where = form.querySelector('#jumpWhere');
  const clamp = (v) => Math.max(1, Math.min(num.total, Math.round(Number(v) || 1)));
  let gen = 0, timer = 0;
  const paint = () => R.style.setProperty('--p', `${(R.value - 1) / Math.max(1, num.total - 1) * 100}%`);
  const preview = (n) => {
    const my = ++gen;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const sid = await sectionForSerial(work, n);
        const it = (await loadSection(work, sid)).items.find(x => x.n === n);
        if (my === gen && it) where.textContent = `${sectionLabel(work, sid)}　${it.ja}`;
      } catch (_) { if (my === gen) where.textContent = ''; }
    }, 90);
  };
  R.addEventListener('input', () => { N.value = R.value; paint(); preview(clamp(R.value)); });
  N.addEventListener('input', () => { if (N.value) { R.value = clamp(N.value); paint(); preview(clamp(N.value)); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); moveTo(() => jumpToSerial(clamp(N.value))); });
  paint(); preview(clamp(N.value));
}

// 作品の中をさがす（日本語・英語の両方。ひらがな／カタカナ、大文字／小文字は区別しない）
const HIT_MAX = 80;
function mountFind(body, work) {
  const input = body.querySelector('#findQ'), out = body.querySelector('#findOut');
  let all = null, timer = 0, gen = 0;
  const load = async () => {
    const secs = await Promise.all(work.sections.map(sid => loadSection(work, sid).catch(() => null)));
    return secs.filter(Boolean).flatMap(sec => sec.items.filter(it => !it.heading).map(it => ({ n: it.n, sid: sec.id, ja: it.ja, en: plainEnglish(it.en) })));
  };
  // 見つけた語のまわりだけを切り出して印をつける
  const cut = (text, q, width) => {
    const at = foldText(text).indexOf(q);
    if (at < 0 || foldText(text).length !== text.length) return escapeHtml(text.length > width * 2 ? text.slice(0, width * 2) + '…' : text);
    const from = Math.max(0, at - width), to = Math.min(text.length, at + q.length + width);
    return `${from ? '…' : ''}${escapeHtml(text.slice(from, at))}<mark>${escapeHtml(text.slice(at, at + q.length))}</mark>${escapeHtml(text.slice(at + q.length, to))}${to < text.length ? '…' : ''}`;
  };
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const my = ++gen, q = foldText(input.value.trim());
      if (!q) { out.innerHTML = ''; return; }
      if (!all) { out.innerHTML = '<p class="set-note">さがしています…</p>'; all = await load(); }
      if (my !== gen) return;
      const hits = all.filter(r => foldText(r.ja).includes(q) || foldText(r.en).includes(q));
      out.innerHTML = `<p class="set-note" role="status">${hits.length ? `${hits.length}文みつかりました${hits.length > HIT_MAX ? `（はじめの${HIT_MAX}文を表示）` : ''}` : 'みつかりませんでした'}</p>`
        + hits.slice(0, HIT_MAX).map(r => `<button type="button" class="hit" data-n="${r.n}" data-s="${r.sid}"><small>${r.n}・${escapeHtml(sectionLabel(work, r.sid))}</small><strong>${cut(r.ja, q, 26)}</strong><em lang="en-GB">${cut(r.en, q, 48)}</em></button>`).join('');
    }, 220);
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) input.blur(); });
}

// ============================================================
// 長押しメニュー（しおり・コピー・ゆっくり再生）
// ============================================================
export function openRowMenu(idx) {
  const item = reader.sec?.items[idx];
  if (!item || item.heading) return;
  const marked = store.bookmarks(reader.work.id).some(b => b.n ? b.n === item.n : b.s === reader.sec.id && b.i === idx);
  const icon = (id) => `<svg><use href="#${id}"/></svg>`;
  openSheet(`通し番号 ${item.n}`, `
    <div class="act-preview"><small>${escapeHtml(sectionLabel(reader.work, reader.sec.id))}・${item.k}/${reader.sec.count}</small><p>${escapeHtml(item.ja)}</p><p class="en" lang="en-GB">${escapeHtml(plainEnglish(item.en))}</p></div>
    <div class="act-list">
      <button type="button" data-a="bm">${icon('i-bookmark')}${marked ? 'しおりを外す' : 'しおりを挟む'}</button>
      <button type="button" data-a="from">${icon('i-flow')}ここから続けて読み上げ</button>
      <button type="button" data-a="slow">${icon('i-slow')}ゆっくり読み上げ</button>
      <button type="button" data-a="copy-en">${icon('i-copy')}英文をコピー</button>
      <button type="button" data-a="copy-ja">${icon('i-copy')}和文をコピー</button>
    </div>
  `, {
    onMount(body) {
      body.addEventListener('click', async (e) => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        speech.unlock();
        closeSheet();
        if (a === 'bm') toggleBookmark(idx);
        if (a === 'from') playIndex(idx, { flow: true });
        if (a === 'slow') playIndex(idx, { flow: false, rate: Math.max(0.55, reader.settings.rate - 0.25) });
        if (a === 'copy-en') toast(await copyText(plainEnglish(item.en)) ? '英文をコピーしました' : 'コピーできませんでした');
        if (a === 'copy-ja') toast(await copyText(item.ja) ? '和文をコピーしました' : 'コピーできませんでした');
      });
    }
  });
}

// ============================================================
// 設定（表示・音声・旅行）
// ============================================================
let applySettingsFn = () => {};
export function setApplySettings(fn) { applySettingsFn = fn; }
export function setSetting(key, value) {
  const s = store.setSetting(key, value);
  applySettingsFn(s, key);
  return s;
}

const seg = (key, options, current, cls = '') =>
  `<div class="seg ${cls}" data-seg="${key}">${options.map(([v, label]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(current)}">${label}</button>`).join('')}</div>`;
// テーマは色の見本で選ぶ（クリック処理は seg と共通：data-seg の直下の button）
const THEMES = [['auto', '自動'], ['paper', '紙'], ['sage', '若草'], ['daylight', '昼'], ['night', '夜'], ['indigo', '藍']];
const themePick = (current) =>
  `<div class="theme-pick" data-seg="theme" role="group" aria-label="テーマ">${THEMES.map(([v, label]) =>
    `<button type="button" data-v="${v}" aria-pressed="${v === current}"><span class="tp-page" aria-hidden="true"><i></i><i></i></span><span class="tp-name">${label}</span></button>`).join('')}</div>`;
const sw = (key, on, label) => `<button type="button" class="switch" role="switch" data-sw="${key}" aria-checked="${!!on}" aria-label="${label}"></button>`;
const swRow = (key, on, label, note = '') => `<div class="set-row"><span>${label}${note ? `<small>${note}</small>` : ''}</span>${sw(key, on, label)}</div>`;

// 端末ごとの「声が出ない・機械っぽい」ときの案内（OS の版でメニュー名が少し違うことがあります）
function voiceHint() {
  const base = '消音スイッチ・音量と、端末にイギリス英語の声が入っているかをご確認ください。';
  if (platform.ios) return base + '<br>iPhone：設定 → アクセシビリティ → 読み上げコンテンツ → 声 → 英語 で、英国の Daniel などの「拡張」版を入れると、ずっと自然になります（端末内なので圏外でも鳴ります）。';
  if (platform.android) return base + '<br>Android：端末の設定の「テキスト読み上げ」→ Google 音声エンジン → 音声データ で English (United Kingdom) を入れておくと、圏外でも鳴ります（場所は機種によって違います）。';
  if (platform.mac) return base + '<br>Mac：システム設定 → アクセシビリティ → 読み上げコンテンツ → システムの声 → 声を管理 で、英語（イギリス）の声を追加できます。';
  if (platform.windows) return base + '<br>Windows：設定 → 時刻と言語 → 音声 で English (United Kingdom) を追加できます。Edge なら自然な「Natural」の声が使えます（要ネット）。';
  return base;
}
// ホーム画面に追加（インストール）：ボタンが出せる端末はボタン、iPhone などは手順
function installRow() {
  if (install.standalone) return '';
  if (install.canPrompt) return '<div class="set-row"><span>アプリとしてインストール<small>全画面で開けて、端末保存も消えにくくなります</small></span><button type="button" class="btn primary" data-a="install">インストール</button></div>';
  const h = install.hint();
  return h ? `<p class="set-note">${escapeHtml(h)}</p>` : '';
}

let settingsTab = '';
export async function openSettings() {
  const s = store.settings();
  const voices = speech.britishVoices();
  const auto = speech.autoVoice();
  const kind = (v) => speech.isLocal(v) ? 'オフライン可' : '要ネット';
  const voiceOptions = voices.length
    ? `<option value="">自動（${escapeHtml(speech.label(auto) || 'en-GB')}）</option>` + voices.map(v => `<option value="${escapeHtml(v.voiceURI)}" ${v.voiceURI === s.voice ? 'selected' : ''}>${escapeHtml(speech.label(v))}（${escapeHtml(v.lang)}・${kind(v)}）</option>`).join('')
    : '<option value="">この端末にイギリス英語の声が見つかりません</option>';
  const reading = !$('#reader').hidden;
  const work = reading ? reader.work : null;
  const saved = work ? await isWorkSaved(work) : false;
  const savedAll = await savedWorkIds(catalog);
  const info = await storageInfo();
  const mb = (n) => (n / 1048576).toFixed(1);
  const tab = settingsTab || 'look';
  const pane = (id) => `data-pane="${id}"${id === tab ? '' : ' hidden'}`;
  const pct = (v) => `${Math.round(v * 100)}%`;

  openSheet('設定', `
    ${tabsHtml([['look', '見た目'], ['voice', '読み上げ'], ['trip', '旅じたく'], ['etc', 'その他']], tab)}
    <div ${pane('look')}>
      <div class="size-row"><span aria-hidden="true">あ</span><input type="range" class="slider" id="setScale" min="0.85" max="1.5" step="0.05" value="${s.scale}" style="--p:${(s.scale - 0.85) / 0.65 * 100}%" aria-label="文字サイズ"><span aria-hidden="true">あ</span><output id="scaleOut">${pct(s.scale)}</output></div>
      <div class="set-row stack"><span>テーマ</span>${themePick(s.theme)}</div>
      <div class="set-row"><span>行間</span>${seg('lead', [[0.92, 'つめる'], [1, '標準'], [1.15, 'ゆったり']], s.lead)}</div>
      <div class="set-row"><span>書体</span>${seg('font', [['', '明朝'], ['sans', 'ゴシック']], s.font)}</div>
      ${swRow('showSerial', s.showSerial, '通し番号', '作品全体での番号')}
      ${swRow('showLocal', s.showLocal, 'ページ内番号', 'このページの何番目か')}
    </div>
    <div ${pane('voice')}>
      <div class="set-row stack"><span>速さ</span>${seg('rate', CONFIG.speech.rates.map(r => [r, r.toFixed(1)]), s.rate, 'full')}</div>
      <div class="set-row stack"><span>声（イギリス英語）</span><select class="set-select" data-select="voice" aria-label="声">${voiceOptions}</select></div>
      ${swRow('continuous', s.continuous, 'タップした文から続けて読む', 'オフならその文だけ。下の中央の ▶ は、いつでも続けて読みます')}
      ${swRow('follow', s.follow, 'スクロール追従', 'スクロールして止めた位置の英語を読む')}
      ${swRow('wordMark', s.wordMark, '読んでいる単語に下線', '読み上げの間だけ。端末の声によっては出ません')}
      <div class="set-note"><details><summary>声が出ない・機械っぽいときは</summary>${voiceHint()}</details></div>
    </div>
    <div ${pane('trip')}>
      <div class="set-row"><span>全作品を端末に保存<small id="allState">${savedAll.size} / ${catalog.length}作を保存ずみ・${mb(info.usage)} MB</small></span><button type="button" class="btn${savedAll.size < catalog.length ? ' primary' : ''}" data-a="offline-all"${savedAll.size < catalog.length ? '' : ' disabled'}>${savedAll.size < catalog.length ? '保存' : '保存ずみ'}</button></div>
      ${work ? `<div class="set-row"><span>「${escapeHtml(work.title)}」<small id="offlineState">${saved ? '端末に保存ずみ' : '未保存'}</small></span><button type="button" class="btn" data-a="offline">${saved ? '消す' : '保存'}</button></div>` : ''}
      ${swRow('autoOffline', s.autoOffline, '開いた作品を自動で保存', '電波のあるうちに開いておけば、機内・圏外でも読める')}
      ${swRow('wakeLock', s.wakeLock, '読書中は画面を消さない', wakeLock.supported ? '電池を多めに使います' : 'この端末では使えません')}
      ${swRow('autoOpenLast', s.autoOpenLast, '起動したら前回の本を開く')}
      ${installRow()}
    </div>
    <div ${pane('etc')}>
      ${swRow('spoilerGuard', s.spoilerGuard, 'メモのネタバレ防止', 'まだ読んでいない所で初登場する人物は隠す')}
      ${swRow('selectable', s.selectable, '文字選択モード', '長押しで単語を選んで辞書を引く（長押しメニューは止まります）')}
      <div class="set-row"><span>使い方</span><button type="button" class="btn" data-a="help">見る</button></div>
      <div class="set-row"><span>端末の引っ越し<small>読書位置・しおり・設定を書き出し／読み込み</small></span><span class="btn-pair"><button type="button" class="btn" data-a="export">書出</button><button type="button" class="btn" data-a="import">読込</button></span></div>
      <p class="set-note">version ${escapeHtml(window.BOOKS_INDEX?.version || 'dev')}</p>
    </div>
  `, {
    half: reading && tab === 'look', clear: reading && tab === 'look',
    onMount(body) {
      const scale = body.querySelector('#setScale');
      scale.addEventListener('input', () => {
        const v = Number(scale.value);
        scale.style.setProperty('--p', `${(v - 0.85) / 0.65 * 100}%`);
        body.querySelector('#scaleOut').textContent = pct(v);
        setSetting('scale', v);
      });
      body.addEventListener('click', async (e) => {
        const tabBtn = e.target.closest('[data-tab]');
        if (tabBtn) {
          settingsTab = tabBtn.dataset.tab;
          switchTab(body, settingsTab);
          const look = reading && settingsTab === 'look';
          setSheetStyle({ half: look, clear: look });
          return;
        }
        const segBtn = e.target.closest('[data-seg] button');
        if (segBtn) {
          const key = segBtn.parentElement.dataset.seg;
          const v = ['lead', 'rate'].includes(key) ? Number(segBtn.dataset.v) : segBtn.dataset.v;
          segBtn.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === segBtn)));
          setSetting(key, v);
          if (key === 'rate' && work) { speech.unlock(); playIndex(reader.playingIdx >= 0 ? reader.playingIdx : reader.anchor.idx, { flow: reader.playingIdx >= 0 && reader.flow }); }
          return;
        }
        const swBtn = e.target.closest('[data-sw]');
        if (swBtn) {
          const on = swBtn.getAttribute('aria-checked') !== 'true';
          swBtn.setAttribute('aria-checked', String(on));
          if (swBtn.dataset.sw === 'follow') speech.unlock();
          setSetting(swBtn.dataset.sw, on);
          return;
        }
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (a === 'help') { openHelp(); return; }
        if (a === 'install') { if (await install.prompt()) toast('インストールしました'); closeSheet(); return; }
        if (a === 'offline' && work) {
          const btn = e.target.closest('[data-a]');
          if (await isWorkSaved(work)) {
            await removeWork(work);
            $('#offlineState').textContent = '未保存';
            btn.textContent = '保存';
          } else {
            btn.disabled = true;
            const r = await saveWork(work, (d, t) => { $('#offlineState').textContent = `保存中… ${d}/${t}`; });
            btn.disabled = false;
            $('#offlineState').textContent = r.ok ? '端末に保存ずみ' : `一部失敗（${r.failed}件）。電波の良い所でもう一度`;
            if (r.ok) btn.textContent = '消す';
          }
          return;
        }
        if (a === 'offline-all') {
          const btn = e.target.closest('[data-a]');
          btn.disabled = true;
          let failed = 0;
          for (const [k, w] of catalog.entries()) {
            const el = $('#allState');
            if (el) el.textContent = `保存しています… ${k + 1} / ${catalog.length}作`;
            failed += (await saveWork(w)).failed || 0;
          }
          btn.disabled = !failed;
          btn.textContent = failed ? 'もう一度' : '保存ずみ';
          const el = $('#allState');
          if (el) el.textContent = failed ? `${failed}件保存できませんでした` : `${catalog.length}作すべて保存ずみ。圏外でも読めます`;
          toast(failed ? `${failed}件保存できませんでした` : '全作品を端末に保存しました');
          return;
        }
        if (a === 'export') {
          const ok = await copyText(store.exportAll());
          toast(ok ? '引っ越しデータをコピーしました。新しい端末で「読込」に貼り付け' : 'コピーできませんでした');
          return;
        }
        if (a === 'import') {
          const text = prompt('書き出したデータを貼り付けてください');
          if (!text) return;
          try { store.importAll(text); toast('読み込みました。再起動します'); setTimeout(() => location.reload(), 900); }
          catch (_) { toast('読み込めませんでした（形式が違います）'); }
        }
      });
      body.querySelector('[data-select="voice"]')?.addEventListener('change', (e) => {
        setSetting('voice', e.target.value);
        speech.unlock();
        if (work) playIndex(reader.anchor.idx, { flow: false });
      });
    }
  });
}

// ============================================================
// 使い方
// ============================================================
export function openHelp() {
  const mouse = platform.mouse;
  const k = (...keys) => keys.map(x => `<span class="kbd">${x}</span>`).join('');
  const li = (icon, title, text) => `<li><i><svg><use href="#${icon}"/></svg></i><span><b>${title}</b>${text}</span></li>`;
  const items = mouse ? [
    li('i-play', '文をクリック', '左右どちらでも、その文の英語をイギリス英語で読み上げ。もう一度で停止。ドラッグで文字を選んでコピー・辞書引きもできます。'),
    li('i-memo', '人物・用語のメモ', `二本指で左へスワイプ、または ${k('M')}。画面が広いと本文の右の余白に出ます。`),
    li('i-bookmark', '右クリック', 'しおり・コピー・ゆっくり読み上げ（Shift＋右クリックでブラウザのメニュー）。')
  ] : [
    li('i-sound', '文をタップ', '左右どちらでも、その文の英語をイギリス英語で読み上げ。もう一度タップで停止。'),
    li('i-memo', '左へはらう', '人物・用語のメモが右から出ます。日本語は見えたまま。右へはらうとしまえます。'),
    li('i-bookmark', '長押し', 'しおり・コピー・ゆっくり読み上げ。')
  ];
  openSheet('使い方', `
    <ul class="help-list">
      ${items.join('')}
      ${li('i-play', '下の中央の ▶', 'いま読んでいる所から、続けて読み上げ。ページもまたぎます。鳴っている間は、前後の文・速さ・連続の切り替えが出ます。')}
      ${li('i-follow', '追従', 'オンにすると、タップしなくても、スクロールして止めた位置（左端の金の印）の英語を読み上げ。')}
      ${li('i-toc', '目次', '通し番号のつまみで好きな所へ。しおりと、作品の中の検索もここ。')}
      ${li('i-offline', '続きから・圏外でも', '読んでいる位置は自動で保存。一度開いた作品は端末に残り、機内でも読めます。')}
    </ul>
    ${mouse || matchMedia('(any-hover: hover)').matches ? `
    <h3 class="help-h">キーボード</h3>
    <ul class="help-list keys">
      <li><b>${k('Space')}</b><span>再生／停止</span></li>
      <li><b>${k('J')}${k('K')}</b><span>次の文／前の文を読む（${k('Shift')}＋${k('↓')}${k('↑')} でも）</span></li>
      <li><b>${k('P')}${k('N')}</b><span>前のページ／次のページ</span></li>
      <li><b>${k('F')}${k('C')}</b><span>追従／連続の切り替え</span></li>
      <li><b>${k('B')}</b><span>いまの文にしおり</span></li>
      <li><b>${k('T')}${k('/')}</b><span>目次／作品の中をさがす</span></li>
      <li><b>${k(',')}${k('?')}</b><span>設定／この画面</span></li>
    </ul>` : ''}
    <button type="button" class="btn primary wide help-go" data-act="sheet-close">読みはじめる</button>
  `, { onClose: () => store.setSetting('seenHelp', true) });
}
