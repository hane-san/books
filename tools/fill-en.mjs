#!/usr/bin/env node
// 英語欄の書き出し・流し込み（通し番号で対応づける）
// ------------------------------------------------------------
//   node tools/fill-en.mjs <作品ID> --dump [--empty]     … 「通し番号<TAB>日本語」の作業表を標準出力へ
//   node tools/fill-en.mjs <作品ID> <英語.txt> [--force] … 作業表に英語を書いたファイルを章ファイルへ流し込む
//
// 英語ファイルの形式（1行1ブロック。空行と # で始まる行は無視）:
//   1	Varka, a girl of thirteen, is rocking the cradle.
//   2	She **can barely keep her eyes open**.
//
// 通し番号＝アプリに出る太字の番号（見出し行を除いて作品の頭から数えた番号）。
// --force がなければ、すでに英語が入っている行は上書きしない。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const [id, src] = args.filter(a => !a.startsWith('--'));
if (!id) { console.error('使い方: node tools/fill-en.mjs <作品ID> (--dump | <英語.txt>)'); process.exit(1); }

const dir = path.join(ROOT, 'data/works', id);
const files = fs.readdirSync(dir).filter(f => /^\d{3}\.js$/.test(f)).sort();
const isHeading = ([ja, en]) => /^[〇一二三四五六七八九十百千]+$/.test(String(ja).trim()) && /^\d+$/.test(String(en).trim());

const sections = files.map(f => {
  const sb = { window: {} }; vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), sb);
  const sid = f.slice(0, 3);
  const sec = sb.window.STORY_SECTIONS[`${id}:${sid}`];
  if (!sec) throw new Error(`${f}: window.STORY_SECTIONS['${id}:${sid}'] がありません`);
  return { sid, file: f, rows: sec.rows };
});

if (flag('dump')) {
  let n = 0;
  for (const s of sections) {
    console.log(`# ${s.sid}`);
    for (const r of s.rows) {
      if (isHeading(r)) { console.log(`# 見出し ${r[0]}`); continue; }
      n++;
      if (flag('empty') && r[1]) continue;
      console.log(`${n}\t${r[0]}`);
    }
  }
  process.exit(0);
}

if (!src) { console.error('英語ファイルを指定してください'); process.exit(1); }
const en = new Map();
for (const line of fs.readFileSync(src, 'utf8').split(/\r?\n/)) {
  if (!line.trim() || line.startsWith('#')) continue;
  const m = line.match(/^(\d+)\s*(?:\t|\|)\s*(.*)$/);
  if (!m) { console.error(`形式違い: ${line.slice(0, 60)}`); process.exit(1); }
  if (en.has(Number(m[1]))) { console.error(`通し番号の重複: ${m[1]}`); process.exit(1); }
  en.set(Number(m[1]), m[2].trim());
}

let n = 0, filled = 0, kept = 0;
const missing = [];
for (const s of sections) {
  for (const r of s.rows) {
    if (isHeading(r)) continue;
    n++;
    if (!en.has(n)) { if (!r[1]) missing.push(n); continue; }
    if (r[1] && !flag('force')) { kept++; en.delete(n); continue; }
    r[1] = en.get(n); en.delete(n); filled++;
  }
  const body = s.rows.map(([ja, e]) => `[${JSON.stringify(ja)},${JSON.stringify(e)}]`).join(',\n');
  fs.writeFileSync(path.join(dir, s.file),
    `window.STORY_SECTIONS=window.STORY_SECTIONS||{};\nwindow.STORY_SECTIONS['${id}:${s.sid}']={id:'${s.sid}',rows:[\n${body}\n]};\n`);
}
console.log(`${id}: ${n} ブロック中 ${filled} 行を流し込み${kept ? ` / 既存 ${kept} 行は保持（--force で上書き）` : ''}`);
if (en.size) console.log(`余った通し番号（本文にない）: ${[...en.keys()].join(', ')}`);
if (missing.length) console.log(`英語が空のまま: ${missing.length} 行（${missing.slice(0, 20).join(', ')}${missing.length > 20 ? ' …' : ''}）`);
