// 端末内保存（localStorage）。読書位置・設定・しおりはすべてここを通す。
import { CONFIG } from './config.js';

const NS = 'aozora:';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(NS + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (_) { return fallback; }
}
let sealed = false; // 引っ越しデータを読み込んだ後は、再起動するまで書かない（いまの画面の位置で上書きしないため）
function write(key, value) {
  if (sealed) return;
  try { localStorage.setItem(NS + key, JSON.stringify(value)); } catch (_) { /* 容量超過・プライベートモード */ }
}
function remove(key) {
  try { localStorage.removeItem(NS + key); } catch (_) { /* プライベートモード */ }
}

const DEFAULT_SETTINGS = {
  theme: 'auto',          // auto / paper / daylight / night / sage / indigo
  scale: 1,               // 文字サイズ倍率
  lead: 1,                // 行間
  font: '',               // 書体（空＝明朝 / sans＝ゴシック）
  rate: CONFIG.speech.defaultRate,
  voice: '',              // voiceURI。空なら自動
  follow: false,          // スクロール追従再生
  continuous: false,      // 文をタップしたときも、読み終えたら次の文へ続ける
  wordMark: true,         // 読み上げている単語に下線
  wakeLock: false,        // 画面を消さない
  spoilerGuard: true,     // メモのネタバレ防止
  showSerial: true,       // 通し番号
  showLocal: true,        // 章内番号
  selectable: false,      // 文字選択（辞書引き）モード
  autoOpenLast: true,     // 起動時に前回の本を開く
  autoOffline: CONFIG.autoOfflineDefault,
  seenHelp: false
};

const sameMark = (a, b) => (a.n && b.n) ? a.n === b.n : (a.s === b.s && a.i === b.i);

export const store = {
  get: read,   // 小物（棚の開閉など）
  set: write,
  settings() { return { ...DEFAULT_SETTINGS, ...read('settings', {}) }; },
  setSetting(key, value) {
    const s = { ...read('settings', {}), [key]: value };
    write('settings', s);
    return { ...DEFAULT_SETTINGS, ...s };
  },

  lastWork() { return read('lastWork', ''); },
  setLastWork(id) { write('lastWork', id); },

  // 読書位置: { s: 章ID, i: 章内の行index, f: 行内の位置(0-1), n: 通し番号, t: 時刻 }
  position(workId) { return read(`pos:${workId}`, null); },
  setPosition(workId, pos) {
    write(`pos:${workId}`, { ...pos, t: Date.now() });
    if (pos.n && pos.n > this.furthest(workId)) write(`far:${workId}`, pos.n);
  },
  furthest(workId) { return read(`far:${workId}`, 0); },
  // 作品の文の数 total を超える番号は、ほかの本の位置がまぎれ込んだもの（読み込み失敗時に書いてしまう不具合が、以前あった）
  repairPosition(workId, total) {
    if (!total) return;
    const pos = this.position(workId);
    const valid = !!pos && !(pos.n > total);
    if (pos && !valid) remove(`pos:${workId}`);
    if (this.furthest(workId) > total) {
      if (valid && pos.n) write(`far:${workId}`, pos.n); else remove(`far:${workId}`);
    }
  },

  bookmarks(workId) { return read(`bm:${workId}`, []); },
  // しおりは通し番号 n で見分ける（章の区切り直しで章ID・行indexが変わっても同じ文を指す）
  toggleBookmark(workId, mark) {
    const list = this.bookmarks(workId);
    const at = list.findIndex(b => sameMark(b, mark));
    if (at >= 0) list.splice(at, 1); else list.push({ ...mark, t: Date.now() });
    list.sort((a, b) => (a.n || 0) - (b.n || 0));
    write(`bm:${workId}`, list);
    return at < 0; // true = 追加した
  },
  removeBookmark(workId, mark) {
    write(`bm:${workId}`, this.bookmarks(workId).filter(b => !sameMark(b, mark)));
  },

  // 端末の引っ越し用：全部まとめて書き出し／読み込み
  exportAll() {
    const out = {};
    for (let k = 0; k < localStorage.length; k++) {
      const key = localStorage.key(k);
      if (key && key.startsWith(NS)) out[key] = localStorage.getItem(key);
    }
    return JSON.stringify(out);
  },
  // 書き出したものでなければ例外を投げ、1件も書き込まない
  importAll(json) {
    const entries = Object.entries(JSON.parse(json) ?? {}).filter(([key]) => key.startsWith(NS));
    if (!entries.length) throw new Error('書き出したデータではありません');
    entries.forEach(([, value]) => JSON.parse(value));
    entries.forEach(([key, value]) => localStorage.setItem(key, value));
    sealed = true;
  }
};
