// 文字の扱い（画面に依らない純粋な関数だけ）。アプリ（js/）と道具（tools/）の両方から使う

// ---- 見出し行（日本語が漢数字だけ＋英語が算用数字だけ）：番号・音声の対象外 ----
const KANJI_NUMBER = /^[〇一二三四五六七八九十百千]+$/;
export const isKanjiNumber = (text) => KANJI_NUMBER.test(String(text ?? '').trim());
export const isHeading = (ja, en) => isKanjiNumber(ja) && /^\d+$/.test(String(en ?? '').trim());

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (text) => String(text ?? '').replace(/[&<>"']/g, c => ESCAPES[c]);

// 端末に残っている古い本文データには、フレーズの印「**…**」が入っていることがある（いまのデータには無い）
export const plainEnglish = (raw) => String(raw ?? '').replace(/\*\*/g, '');

// 検索用にそろえる：大文字小文字・全角半角・カタカナひらがなの違いを無視する
export const foldText = (text) => String(text ?? '').normalize('NFKC').toLowerCase()
  .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

// 長い文を「. ! ? ; :」の後ろで区切って maxLen 以下のかたまりにする（それでも長ければ「,」で）
export function splitForSpeech(text, maxLen) {
  if (text.length <= maxLen) return [text];
  const pack = (pieces) => {
    const out = [];
    let buf = '';
    for (const p of pieces) {
      if ((buf + p).length > maxLen && buf) { out.push(buf.trim()); buf = ''; }
      buf += p;
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  };
  const sentences = pack(text.match(/[^.!?;:]+[.!?;:]+["”’)]*\s*|[^.!?;:]+$/g) || [text]);
  return sentences.flatMap(s => s.length <= maxLen ? [s] : pack(s.match(/[^,—]+[,—]+\s*|[^,—]+$/g) || [s]));
}
