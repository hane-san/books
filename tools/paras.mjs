#!/usr/bin/env node
// 段落の印を原文から付け直す（すでに英語まで入っている作品向け）
// ------------------------------------------------------------
//   node tools/paras.mjs <作品ID> <青空文庫の .txt / .html> [--write]
//
// 原文を aozora-split.mjs と同じ規則で文に分け、いまの章ファイルの各行が原文のどこにあるかを
// 先頭から順に突き合わせる。行の頭が原文の段落の頭（改行の直後）に当たれば [ja, en, 1] にする。
// 行を削った・〔訳注〕を外した・＊を消した・二つの文をつないだ、程度の手直しは吸収する。
// --write なしなら結果の確認だけ（書き換えない）。
import { parseSource } from './aozora-split.mjs';
import { readWork, writeSection, isHeading } from './lib/works.mjs';

const args = process.argv.slice(2);
const [id, src] = args.filter(a => !a.startsWith('--'));
if (!id || !src) { console.error('使い方: node tools/paras.mjs <作品ID> <原文ファイル> [--write]'); process.exit(1); }

// 突き合わせ用の正規化：空白・＊・〔…〕（訳注）・記号の揺れを落とす
export const norm = (s) => String(s)
  .replace(/〔[^〕]*〕/g, '')
  .replace(/[\s　＊*「」『』]/g, '') // 括弧：参考アプリ由来の作品は会話を1文ずつ「」で包み直している
  .replace(/[‐－―─]/g, '―');

const { rows: srcRows } = parseSource(src);
// 原文を1本の文字列にし、段落の頭の位置を覚える
let stream = '';
const paraAt = new Set();
for (const r of srcRows) {
  if (isHeading(r)) continue;
  if (r[2] === 1) paraAt.add(stream.length);
  stream += norm(r[0]);
}

const sections = readWork(id);
let cursor = 0, exact = 0, fuzzy = 0, paras = 0;
const lost = [];
let serial = 0;
for (const s of sections) {
  for (const r of s.rows) {
    if (isHeading(r)) { r.length = 2; continue; }
    serial++;
    const t = norm(r[0]);
    if (!t) { r.length = 2; continue; }
    const WINDOW = 4000;
    let p = stream.indexOf(t, cursor);
    if (p >= 0 && p - cursor <= WINDOW) exact++;
    else {
      // 手直しされた行：頭の数文字 → 末尾の数文字の順で探す
      p = -1;
      for (const k of [10, 6]) {
        const head = t.slice(0, k);
        const q = head.length >= 4 ? stream.indexOf(head, cursor) : -1;
        if (q >= 0 && q - cursor <= WINDOW) { p = q; break; }
      }
      if (p < 0) {
        const tail = t.slice(-8);
        const q = tail.length >= 4 ? stream.indexOf(tail, cursor) : -1;
        if (q >= 0 && q - cursor <= WINDOW) p = Math.max(cursor, q + tail.length - t.length);
      }
      if (p >= 0) fuzzy++;
    }
    if (p < 0) { lost.push(`${serial}: ${r[0].slice(0, 30)}`); r.length = 2; continue; }
    // 段落の頭そのもの、または頭から数文字以内（行頭の記号の差）なら段落の始まり
    let para = false;
    for (let d = 0; d <= 1; d++) if (paraAt.has(p - d)) para = true;
    r.length = 2;
    if (para) { r[2] = 1; paras++; }
    cursor = p + Math.max(1, t.length - 2);
  }
}

// 章の頭が段落の途中になっている箇所（章の区切り直しの目安）
const midStarts = sections.filter((s, k) => k > 0 && s.rows.find(r => !isHeading(r))?.[2] !== 1).map(s => s.sid);

console.log(`${id}: 行 ${serial} / 完全一致 ${exact}・近似 ${fuzzy}・不明 ${lost.length} / 段落の頭 ${paras}`);
if (lost.length) console.log('  見つからなかった行:\n   ' + lost.slice(0, 15).join('\n   '));
if (midStarts.length) console.log(`  段落の途中から始まる章: ${midStarts.join(', ')}（tools/rechunk.mjs で区切り直せます）`);
if (args.includes('--write')) {
  for (const s of sections) writeSection(id, s.sid, s.rows);
  console.log('  書き込みました');
}
