// 下から出るシート：目次・しおり・表示と音声の設定・長押しメニュー・使い方
// （片手の親指で届くよう、操作はすべて画面下側に集める）
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { toast, copyText, wakeLock, relativeTime } from './ui.js';
import { escapeHtml, plainEnglish, sectionLabel, sectionPreview, numbering, partFor } from './data.js';
import { isWorkSaved, saveWork, removeWork, storageInfo } from './offline.js';
import { overlays } from './overlays.js';
import { platform, install } from './platform.js';
import { reader, showSection, jumpToSerial, playIndex, toggleBookmark, savePosition } from './reader.js';

const $ = (s) => document.querySelector(s);
let onCloseFn = null;

// ============================================================
// シートの開閉
// ============================================================
export function openSheet(title, html, { onClose, onMount } = {}) {
  $('#sheetTitle').textContent = title;
  // 中身の入れ物を毎回作り直す（前に開いたシートのクリック処理が残って、2回動くのを防ぐ）
  const oldBody = $('#sheetBody'), body = oldBody.cloneNode(false);
  oldBody.replaceWith(body);
  body.innerHTML = html;
  body.scrollTop = 0;
  const sheet = $('#sheet'), back = $('#sheetBackdrop');
  sheet.hidden = false; back.hidden = false;
  requestAnimationFrame(() => { sheet.classList.add('show'); back.classList.add('show'); });
  onCloseFn = onClose || null;
  onMount?.($('#sheetBody'));
  overlays.open('sheet', closeSheet); // Android の戻る・ブラウザの戻るで閉じる
}
export function closeSheet({ fromHistory = false } = {}) {
  const sheet = $('#sheet'), back = $('#sheetBackdrop');
  if (!fromHistory) overlays.closed('sheet');
  if (sheet.hidden) return;
  sheet.classList.remove('show'); back.classList.remove('show');
  sheet.style.transform = '';
  setTimeout(() => { if (!sheet.classList.contains('show')) { sheet.hidden = true; back.hidden = true; } }, 260);
  const fn = onCloseFn; onCloseFn = null; fn?.();
}
export const sheetOpen = () => !$('#sheet').hidden && $('#sheet').classList.contains('show');

export function initSheets() {
  $('#sheetBackdrop').addEventListener('click', closeSheet);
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

export async function openToc(tab = 'toc') {
  const work = reader.work;
  if (!work) return;
  const num = await numbering(work);
  const far = store.furthest(work.id);
  const cur = reader.sec?.id;

  let lastPart = null;
  const tocHtml = work.sections.map(sid => {
    const part = partFor(work, sid);
    const partHead = part && part !== lastPart ? `<div class="toc-part">${escapeHtml(part.ja)}${part.en ? `　<small>${escapeHtml(part.en)}</small>` : ''}</div>` : '';
    lastPart = part;
    const start = num.starts[sid], count = num.counts[sid] || 0, end = start + count - 1;
    const done = far >= end && count > 0;
    return `${partHead}<button type="button" class="toc-item${sid === cur ? ' current' : ''}" data-sid="${sid}">`
      + `<span class="toc-mark">${sid === cur ? '●' : done ? '✓' : ''}</span>`
      + `<div><strong>${escapeHtml(sectionLabel(work, sid, { withPart: false }))}</strong><span>${escapeHtml(sectionPreview(work, sid))}</span></div>`
      + `<span class="toc-range">${count ? `${start}–${end}` : ''}</span></button>`;
  }).join('');

  const marks = store.bookmarks(work.id);
  const bmHtml = marks.length
    ? marks.map(b => `<div class="bm-item"><button type="button" data-bm-s="${b.s}" data-bm-i="${b.i}" data-bm-n="${b.n || ''}"><small>${b.n} ・ ${escapeHtml(sectionLabel(work, b.s))} ・ ${relativeTime(b.t)}</small><strong>${escapeHtml(b.ja)}</strong><em lang="en-GB">${escapeHtml(b.en)}</em></button><button type="button" class="icon-btn" data-bm-del="${b.s}:${b.i}:${b.n || ''}" aria-label="しおりを外す"><svg><use href="#i-close"/></svg></button></div>`).join('')
    : '<p class="set-note">しおりはまだありません。本文の行を長押しすると挟めます。</p>';

  openSheet(work.title, `
    <div class="tabs" role="tablist">
      <button type="button" role="tab" data-tab="toc" aria-selected="${tab === 'toc'}">目次</button>
      <button type="button" role="tab" data-tab="bm" aria-selected="${tab === 'bm'}">しおり ${marks.length || ''}</button>
    </div>
    <div data-pane="toc" ${tab === 'toc' ? '' : 'hidden'}>${tocHtml}${creditHtml(work)}</div>
    <div data-pane="bm" ${tab === 'bm' ? '' : 'hidden'}>${bmHtml}</div>
  `, {
    onMount(body) {
      body.querySelector('.toc-item.current')?.scrollIntoView({ block: 'center' });
      body.addEventListener('click', async (e) => {
        const tabBtn = e.target.closest('[data-tab]');
        if (tabBtn) {
          body.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b === tabBtn)));
          body.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== tabBtn.dataset.tab; });
          return;
        }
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
        const bm = e.target.closest('[data-bm-s]');
        if (!item && !bm) return;
        const back = { s: reader.sec.id, ...reader.anchor };
        closeSheet();
        if (item) await showSection(item.dataset.sid, { i: 0 });
        else await jumpToSerial(Number(bm.dataset.bmN) || 0, { s: bm.dataset.bmS, i: Number(bm.dataset.bmI) });
        savePosition();
        toast('移動しました', {
          action: '元の位置に戻る',
          onAction: async () => { await showSection(back.s, { i: back.idx, f: back.f }); savePosition(); }
        });
      });
    }
  });
}

// ============================================================
// 長押しメニュー（しおり・コピー・ゆっくり再生）
// ============================================================
export function openRowMenu(idx) {
  const item = reader.sec?.items[idx];
  if (!item || item.heading) return;
  const marked = store.bookmarks(reader.work.id).some(b => b.s === reader.sec.id && b.i === idx);
  openSheet(`通し番号 ${item.n}`, `
    <div class="act-preview"><small>${escapeHtml(sectionLabel(reader.work, reader.sec.id))} ・ ${item.k}/${reader.sec.count}</small><p>${escapeHtml(item.ja)}</p><p class="en" lang="en-GB">${escapeHtml(plainEnglish(item.en))}</p></div>
    <div class="act-list">
      <button type="button" data-a="bm">${marked ? 'しおりを外す' : 'しおりを挟む'}</button>
      <button type="button" data-a="from">ここから連続再生</button>
      <button type="button" data-a="slow">ゆっくり再生</button>
      <button type="button" data-a="copy-en">英文をコピー</button>
      <button type="button" data-a="copy-ja">和文をコピー</button>
    </div>
  `, {
    onMount(body) {
      body.addEventListener('click', async (e) => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        speech.unlock();
        closeSheet();
        if (a === 'bm') toggleBookmark(idx);
        if (a === 'from') { setSetting('continuous', true); playIndex(idx); toast('連続再生 ON'); }
        if (a === 'slow') playIndex(idx, { rate: Math.max(0.6, reader.settings.rate - 0.25) });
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

const seg = (key, options, current) =>
  `<div class="seg" data-seg="${key}">${options.map(([v, label]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(current)}">${label}</button>`).join('')}</div>`;
// テーマは色の見本で選ぶ（クリック処理は seg と共通：data-seg の直下の button）
const THEMES = [['auto', '自動'], ['paper', '紙'], ['sage', '若草'], ['daylight', '昼'], ['night', '夜'], ['indigo', '藍']];
const themePick = (current) =>
  `<div class="theme-pick" data-seg="theme" role="group" aria-label="テーマ">${THEMES.map(([v, label]) =>
    `<button type="button" data-v="${v}" aria-pressed="${v === current}"><span class="tp-page" aria-hidden="true"><i></i><i></i></span><span class="tp-name">${label}</span></button>`).join('')}</div>`;
const sw = (key, on) => `<button type="button" class="switch" role="switch" data-sw="${key}" aria-checked="${!!on}"></button>`;

// 端末ごとの「声が出ない・機械っぽい」ときの案内（OS の版でメニュー名が少し違うことがあります）
function voiceHint() {
  const base = '声が出ないときは、消音スイッチ・音量と、端末にイギリス英語の声が入っているかをご確認ください。';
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
  return h ? `<p class="set-note">📱 ${escapeHtml(h)}</p>` : '';
}

export async function openSettings() {
  const s = store.settings();
  const voices = speech.britishVoices();
  const auto = speech.autoVoice();
  const tag = (v) => speech.isLocal(v) ? 'オフライン可' : '要ネット';
  const voiceOptions = voices.length
    ? `<option value="">自動（${escapeHtml(speech.label(auto) || 'en-GB')}）</option>` + voices.map(v => `<option value="${escapeHtml(v.voiceURI)}" ${v.voiceURI === s.voice ? 'selected' : ''}>${escapeHtml(speech.label(v))}（${escapeHtml(v.lang)}・${tag(v)}）</option>`).join('')
    : '<option value="">この端末にイギリス英語の声が見つかりません</option>';
  const work = reader.work;
  const saved = work ? await isWorkSaved(work) : false;
  const info = await storageInfo();
  const mb = (n) => (n / 1048576).toFixed(1);

  openSheet('表示と音声', `
    <div class="set-group">
      <h3>表示</h3>
      <div class="set-row"><span>文字サイズ</span>${seg('scale', [[0.9, 'A−'], [1, '標準'], [1.12, 'A+'], [1.25, 'A++']], s.scale)}</div>
      <div class="set-row stack"><span>テーマ<small>屋外は「昼」、夜行バス・機内は「夜」か「藍」。長く読む日は落ち着いた緑の「若草」も</small></span>${themePick(s.theme)}</div>
      <div class="set-row"><span>通し番号<small>作品全体での番号</small></span>${sw('showSerial', s.showSerial)}</div>
      <div class="set-row"><span>ページ内番号<small>このページの何番目か</small></span>${sw('showLocal', s.showLocal)}</div>
      <div class="set-row"><span>文字選択モード<small>長押しで単語を選んで辞書を引く（長押しメニューは止まります）</small></span>${sw('selectable', s.selectable)}</div>
    </div>
    <div class="set-group">
      <h3>音声（イギリス英語）</h3>
      <div class="set-row"><span>速さ</span>${seg('rate', CONFIG.speech.rates.map(r => [r, r.toFixed(1)]), s.rate)}</div>
      <div class="set-row"><span>声</span><select class="set-select" data-select="voice">${voiceOptions}</select></div>
      <div class="set-row"><span>連続再生<small>読み終えたら次の文へ。ページもまたぐ</small></span>${sw('continuous', s.continuous)}</div>
      <div class="set-row"><span>スクロール追従<small>スクロールして止めた位置の英語を読む</small></span>${sw('follow', s.follow)}</div>
      <p class="set-note">${voiceHint()}</p>
    </div>
    <div class="set-group">
      <h3>旅行</h3>
      <div class="set-row"><span>画面を消さない<small>${wakeLock.supported ? '読書中はスリープしない（電池を使います）' : 'この端末では使えません'}</small></span>${sw('wakeLock', s.wakeLock)}</div>
      <div class="set-row"><span>開いた作品を自動で端末に保存<small>電波のあるうちに開いておけば機内・圏外でも読める</small></span>${sw('autoOffline', s.autoOffline)}</div>
      ${work ? `<div class="set-row"><span>「${escapeHtml(work.title)}」<small id="offlineState">${saved ? '端末に保存済み ✓' : '未保存'}</small></span><button type="button" class="btn ${saved ? '' : 'primary'}" data-a="offline">${saved ? '削除' : '端末に保存'}</button></div>` : ''}
      <div class="set-row"><span>全作品を端末に保存<small>使用中 ${mb(info.usage)} MB${info.persisted ? '・消去されにくい設定' : ''}</small></span><button type="button" class="btn" data-a="offline-all">保存</button></div>
      <div class="set-row"><span>起動したら前回の本を開く</span>${sw('autoOpenLast', s.autoOpenLast)}</div>
      ${installRow()}
    </div>
    <div class="set-group">
      <h3>メモ</h3>
      <div class="set-row"><span>ネタバレ防止<small>まだ読んでいない所で初登場する人物は隠す</small></span>${sw('spoilerGuard', s.spoilerGuard)}</div>
    </div>
    <div class="set-group">
      <h3>その他</h3>
      <div class="set-row"><span>使い方</span><button type="button" class="btn" data-a="help">表示</button></div>
      <div class="set-row"><span>端末の引っ越し<small>読書位置・しおり・設定を書き出し／読み込み</small></span><span class="btn-pair"><button type="button" class="btn" data-a="export">書出</button><button type="button" class="btn" data-a="import">読込</button></span></div>
      <p class="set-note">version ${escapeHtml(window.BOOKS_INDEX?.version || 'dev')}</p>
    </div>
  `, {
    onMount(body) {
      body.addEventListener('click', async (e) => {
        const segBtn = e.target.closest('[data-seg] button');
        if (segBtn) {
          const key = segBtn.parentElement.dataset.seg;
          const v = ['scale', 'rate'].includes(key) ? Number(segBtn.dataset.v) : segBtn.dataset.v;
          segBtn.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === segBtn)));
          setSetting(key, v);
          if (key === 'rate' && reader.sec) { speech.unlock(); playIndex(reader.playingIdx >= 0 ? reader.playingIdx : reader.anchor.idx); }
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
            btn.textContent = '端末に保存'; btn.classList.add('primary');
          } else {
            btn.disabled = true;
            const r = await saveWork(work, (d, t) => { $('#offlineState').textContent = `保存中… ${d}/${t}`; });
            btn.disabled = false;
            $('#offlineState').textContent = r.ok ? '端末に保存済み ✓' : `一部失敗（${r.failed}件）。電波の良い所でもう一度`;
            if (r.ok) { btn.textContent = '削除'; btn.classList.remove('primary'); }
          }
          return;
        }
        if (a === 'offline-all') {
          const btn = e.target.closest('[data-a]');
          btn.disabled = true;
          const { catalog } = await import('./data.js');
          let failed = 0;
          for (const [k, w] of catalog.entries()) {
            btn.textContent = `${k + 1}/${catalog.length}`;
            failed += (await saveWork(w)).failed || 0;
          }
          btn.disabled = false;
          btn.textContent = failed ? '再試行' : '保存済 ✓';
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
        if (reader.sec) playIndex(reader.anchor.idx);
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
  const touchItems = `
      <li><b>タップ</b><span>左右どちらをタップしても、その文の英語をイギリス英語で読み上げ。もう一度タップで停止。</span></li>
      <li><b>左へフリック</b><span>画面の中ほどを右から左へ払うと、メモ（人物・用語）が右から出てきます。日本語は見えたままで、タップすれば英語も鳴ります。右へ払うとしまう。</span></li>
      <li><b>長押し</b><span>しおり・コピー・ここから連続再生・ゆっくり再生。</span></li>
      <li><b>戻る</b><span>メモやシートは、Android の戻るボタン・戻るジェスチャーでも閉じます。</span></li>`;
  const mouseItems = `
      <li><b>クリック</b><span>その文の英語をイギリス英語で読み上げ。もう一度クリックで停止。ドラッグで文字を選んでコピー・辞書引きもできます。</span></li>
      <li><b>右クリック</b><span>しおり・コピー・ここから連続再生・ゆっくり再生（Shift＋右クリックでブラウザのメニュー）。</span></li>
      <li><b>メモ</b><span>トラックパッドを二本指で左へスワイプ、または ${k('M')} ${k('←')} で開く（右へスワイプ・${k('→')}・${k('Esc')} でしまう）。画面が広いと本文の右の余白に出ます。</span></li>`;
  openSheet('使い方', `
    <ul class="help-list">
      ${mouse ? mouseItems : touchItems}
      <li><b>追従</b><span>ONにすると、スクロールして止めた位置（左端の▶）の英語を自動で読み上げ。</span></li>
      <li><b>連続</b><span>読み終えたら次の文へ。ページもまたいで続けます。</span></li>
      <li><b>番号</b><span>太字が作品全体の通し番号、小さい数字がページ内の番号。</span></li>
      <li><b>続きから</b><span>読んでいる位置は自動保存。次に開くとそこから再開。</span></li>
      <li><b>オフライン</b><span>一度開いた作品は端末に保存され、機内・圏外でも読めます。</span></li>
    </ul>
    ${mouse || matchMedia('(any-hover: hover)').matches ? `
    <h3 class="help-h">キーボード</h3>
    <ul class="help-list keys">
      <li><b>${k('Space')}</b><span>再生／停止</span></li>
      <li><b>${k('J')}${k('K')}</b><span>次の文／前の文を読む（${k('Shift')}＋${k('↓')}${k('↑')} でも）</span></li>
      <li><b>${k('N')}${k('P')}</b><span>次のページ／前のページ</span></li>
      <li><b>${k('F')}${k('C')}</b><span>追従／連続再生の切り替え</span></li>
      <li><b>${k('B')}</b><span>いまの文にしおり</span></li>
      <li><b>${k('T')}${k(',')}${k('?')}</b><span>目次／設定／この画面</span></li>
    </ul>` : ''}
  `, { onClose: () => store.setSetting('seenHelp', true) });
}
