// 設定（下から出るシート）：見た目・読み上げ・旅じたく・その他
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { $, toast, copyText, wakeLock } from './ui.js';
import { escapeHtml } from './text.js';
import { catalog } from './data.js';
import { isWorkSaved, savedWorkIds, saveWork, removeWork, storageInfo } from './offline.js';
import { platform, install } from './platform.js';
import { openSheet, closeSheet, setSheetLow, tabsHtml, switchTab } from './sheet.js';
import { openHelp } from './help.js';
import { reader } from './reader.js';
import { playback, playIndex } from './playback.js';

// ============================================================
// 設定の変更：保存して、画面へ反映する（反映のしかたは app.js の applySettings）
// ============================================================
let apply = () => {};
export const onSettingChange = (fn) => { apply = fn; };
export function setSetting(key, value) {
  apply(store.setSetting(key, value), key);
}

// ============================================================
// 部品
// ============================================================
const row = (label, note, control) => `<div class="set-row"><span>${label}${note ? `<small>${note}</small>` : ''}</span>${control}</div>`;
const stack = (label, control) => `<div class="set-row stack"><span>${label}</span>${control}</div>`;
const button = (act, label, cls = '') => `<button type="button" class="btn${cls}" data-a="${act}">${label}</button>`;
const choice = (key, options, current, cls = '') =>
  `<div class="seg${cls}" data-choice="${key}">${options.map(([v, label]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(current)}">${label}</button>`).join('')}</div>`;
const toggle = (s, key, label, note = '') =>
  row(label, note, `<button type="button" class="switch" role="switch" data-sw="${key}" aria-checked="${!!s[key]}" aria-label="${label}"></button>`);

// テーマは色の見本で選ぶ
const THEMES = [['auto', '自動'], ['paper', '紙'], ['sage', '若草'], ['daylight', '昼'], ['night', '夜'], ['indigo', '藍']];
const themeChoice = (current) =>
  `<div class="theme-pick" data-choice="theme" role="group" aria-label="テーマ">${THEMES.map(([v, label]) =>
    `<button type="button" data-v="${v}" aria-pressed="${v === current}"><span class="tp-page" aria-hidden="true"><i></i><i></i></span><span class="tp-name">${label}</span></button>`).join('')}</div>`;

const SCALE = { min: 0.85, max: 1.5, step: 0.05 };
const percent = (v) => `${Math.round(v * 100)}%`;
const scaleFill = (v) => percent((v - SCALE.min) / (SCALE.max - SCALE.min));

// ============================================================
// 画面
// ============================================================
let tab = 'look'; // 前に見ていたタブを、次も開く

export async function openSettings() {
  const s = store.settings();
  const work = $('#reader').hidden ? null : reader.work;
  const [saved, savedAll, info] = await Promise.all([work && isWorkSaved(work), savedWorkIds(catalog), storageInfo()]);
  const low = () => !!work && tab === 'look'; // 見た目を変えるときは、後ろの本文を見ながら
  const pane = (id, html) => `<div data-pane="${id}"${id === tab ? '' : ' hidden'}>${html}</div>`;

  openSheet('設定', `
    ${tabsHtml([['look', '見た目'], ['voice', '読み上げ'], ['trip', '旅じたく'], ['etc', 'その他']], tab)}
    ${pane('look', lookPane(s))}
    ${pane('voice', voicePane(s))}
    ${pane('trip', tripPane(s, { work, saved, savedCount: savedAll.size, usage: info.usage }))}
    ${pane('etc', etcPane(s))}
  `, {
    low: low(),
    onMount(body) {
      const scale = body.querySelector('#setScale');
      scale.addEventListener('input', () => {
        const v = Number(scale.value);
        scale.style.setProperty('--p', scaleFill(v));
        $('#scaleOut').textContent = percent(v);
        setSetting('scale', v);
      });
      body.querySelector('#setVoice').addEventListener('change', (e) => {
        setSetting('voice', e.target.value);
        speech.unlock();
        if (work) playIndex(reader.anchor.idx, { flow: false }); // 選んだ声を、いまの文で試す
      });
      body.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const { tab: toTab, sw, a } = btn.dataset;
        const choiceKey = btn.parentElement.dataset.choice;
        if (toTab) { tab = toTab; switchTab(body, tab); setSheetLow(low()); }
        else if (choiceKey) pickChoice(btn, choiceKey, work);
        else if (sw) flipSwitch(btn, sw);
        else if (a) ACTIONS[a](btn, work);
      });
    }
  });
}

const lookPane = (s) => `
  <div class="size-row"><span aria-hidden="true">あ</span><input type="range" class="slider" id="setScale" min="${SCALE.min}" max="${SCALE.max}" step="${SCALE.step}" value="${s.scale}" style="--p:${scaleFill(s.scale)}" aria-label="文字サイズ"><span aria-hidden="true">あ</span><output id="scaleOut">${percent(s.scale)}</output></div>
  ${stack('テーマ', themeChoice(s.theme))}
  ${row('行間', '', choice('lead', [[0.92, 'つめる'], [1, '標準'], [1.15, 'ゆったり']], s.lead))}
  ${row('書体', '', choice('font', [['', '明朝'], ['sans', 'ゴシック']], s.font))}
  ${toggle(s, 'showSerial', '通し番号', '作品全体での番号')}
  ${toggle(s, 'showLocal', 'ページ内番号', 'このページの何番目か')}`;

const voicePane = (s) => `
  ${stack('速さ', choice('rate', CONFIG.speech.rates.map(r => [r, r.toFixed(1)]), s.rate, ' full'))}
  ${stack('声（イギリス英語）', `<select class="set-select" id="setVoice" aria-label="声">${voiceOptions(s.voice)}</select>`)}
  ${toggle(s, 'continuous', 'タップした文から続けて読む', 'オフならその文だけ。下の中央の ▶ は、いつでも続けて読みます')}
  ${toggle(s, 'follow', 'スクロール追従', 'スクロールして止めた位置の英語を読む')}
  ${toggle(s, 'wordMark', '読んでいる単語に下線', '読み上げの間だけ。端末の声によっては出ません')}
  <div class="set-note"><details><summary>声が出ない・機械っぽいときは</summary>${voiceHint()}</details></div>`;

function voiceOptions(current) {
  const voices = speech.britishVoices();
  if (!voices.length) return '<option value="">この端末にイギリス英語の声が見つかりません</option>';
  return `<option value="">自動（${escapeHtml(speech.label(speech.autoVoice()) || 'en-GB')}）</option>`
    + voices.map(v => `<option value="${escapeHtml(v.voiceURI)}" ${v.voiceURI === current ? 'selected' : ''}>${escapeHtml(speech.label(v))}（${escapeHtml(v.lang)}・${speech.isLocal(v) ? 'オフライン可' : '要ネット'}）</option>`).join('');
}

const tripPane = (s, { work, saved, savedCount, usage }) => {
  const rest = savedCount < catalog.length;
  return `
  <div class="set-row"><span>全作品を端末に保存<small id="allState">${savedCount} / ${catalog.length}作を保存ずみ・${(usage / 1048576).toFixed(1)} MB</small></span><button type="button" class="btn${rest ? ' primary' : ''}" data-a="saveAll"${rest ? '' : ' disabled'}>${rest ? '保存' : '保存ずみ'}</button></div>
  ${work ? `<div class="set-row"><span>「${escapeHtml(work.title)}」<small id="workState">${saved ? '端末に保存ずみ' : '未保存'}</small></span>${button('saveWork', saved ? '消す' : '保存')}</div>` : ''}
  ${toggle(s, 'autoOffline', '開いた作品を自動で保存', '電波のあるうちに開いておけば、機内・圏外でも読める')}
  ${toggle(s, 'wakeLock', '読書中は画面を消さない', wakeLock.supported ? '電池を多めに使います' : 'この端末では使えません')}
  ${toggle(s, 'autoOpenLast', '起動したら前回の本を開く')}
  ${installRow()}`;
};

const etcPane = (s) => `
  ${toggle(s, 'spoilerGuard', 'メモのネタバレ防止', 'まだ読んでいない所で初登場する人物は隠す')}
  ${toggle(s, 'selectable', '文字選択モード', '長押しで単語を選んで辞書を引く（長押しメニューは止まります）')}
  ${row('使い方', '', button('help', '見る'))}
  ${row('端末の引っ越し', '読書位置・しおり・設定を書き出し／読み込み', `<span class="btn-pair">${button('exportData', '書出')}${button('importData', '読込')}</span>`)}
  <p class="set-note">version ${escapeHtml(window.BOOKS_INDEX?.version || 'dev')}</p>`;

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
  if (install.canPrompt) return row('アプリとしてインストール', '全画面で開けて、端末保存も消えにくくなります', button('install', 'インストール', ' primary'));
  const hint = install.hint();
  return hint ? `<p class="set-note">${escapeHtml(hint)}</p>` : '';
}

// ============================================================
// 操作
// ============================================================
function pickChoice(btn, key, work) {
  btn.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
  setSetting(key, ['lead', 'rate'].includes(key) ? Number(btn.dataset.v) : btn.dataset.v);
  if (key === 'rate' && work) { // 選んだ速さを、いまの文で試す
    speech.unlock();
    playIndex(playback.on ? playback.idx : reader.anchor.idx, { flow: playback.on && playback.flow });
  }
}

function flipSwitch(btn, key) {
  const on = btn.getAttribute('aria-checked') !== 'true';
  btn.setAttribute('aria-checked', String(on));
  if (key === 'follow') speech.unlock();
  setSetting(key, on);
}

// 保存の途中でシートを閉じても続けるので、状態の表示は「まだ出ていれば」書き換える
const say = (selector, text) => { const el = $(selector); if (el) el.textContent = text; };

const ACTIONS = {
  help: () => openHelp(),

  async install() {
    if (await install.prompt()) toast('インストールしました');
    closeSheet();
  },

  async saveWork(btn, work) {
    if (await isWorkSaved(work)) {
      await removeWork(work);
      say('#workState', '未保存');
      btn.textContent = '保存';
      return;
    }
    btn.disabled = true;
    const r = await saveWork(work, (done, total) => say('#workState', `保存中… ${done}/${total}`));
    btn.disabled = false;
    say('#workState', r.ok ? '端末に保存ずみ' : r.reason || `一部失敗（${r.failed}件）。電波の良い所でもう一度`);
    if (r.ok) btn.textContent = '消す';
  },

  async saveAll(btn) {
    btn.disabled = true;
    let failed = 0;
    for (const [k, w] of catalog.entries()) {
      say('#allState', `保存しています… ${k + 1} / ${catalog.length}作`);
      const r = await saveWork(w);
      if (r.reason) { say('#allState', r.reason); return; }
      failed += r.failed;
    }
    btn.disabled = !failed;
    btn.textContent = failed ? 'もう一度' : '保存ずみ';
    say('#allState', failed ? `${failed}件保存できませんでした` : `${catalog.length}作すべて保存ずみ。圏外でも読めます`);
    toast(failed ? `${failed}件保存できませんでした` : '全作品を端末に保存しました');
  },

  async exportData() {
    const ok = await copyText(store.exportAll());
    toast(ok ? '引っ越しデータをコピーしました。新しい端末で「読込」に貼り付け' : 'コピーできませんでした');
  },

  importData() {
    const text = prompt('書き出したデータを貼り付けてください');
    if (!text) return;
    try {
      store.importAll(text);
    } catch (_) {
      toast('読み込めませんでした（形式が違います）');
      return;
    }
    toast('読み込みました。再起動します');
    setTimeout(() => location.reload(), 900);
  }
};
