#!/usr/bin/env node
// 青空文庫テキスト → ブロック（1文1行）の下書きファイル
// ------------------------------------------------------------
// 使い方:
//   node tools/aozora-split.mjs <青空文庫の .txt または .html> --id <作品ID> [--rows 40] [--dry]
//
//   --id    : 作品ID（data/works/<id>/ に 001.js, 002.js … を書き出す）
//   --rows  : 1章ファイルあたりの目安ブロック数（既定 40）。見出しがある作品は見出しの手前で区切る
//   --out   : 出力先フォルダ（既定 data/works/<id>）
//   --dry   : 書き出さずに分割結果の統計と先頭だけ表示
//   --force : 既存ファイルを上書き
//
// 出力は英語欄が空の下書き。英語は docs/prompt-template.md の手順で埋める。
// 区切りのルールは docs/conversion-rules.md（参考アプリ English through Stories と同じ）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sectionSource } from './lib/works.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---- 引数 ---------------------------------------------------------------
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const VALUE_OPTS = new Set(['--id', '--rows', '--out']);
const input = args.filter((a, i) => !a.startsWith('--') && !VALUE_OPTS.has(args[i - 1]))[0];

// ---- 文字コード -----------------------------------------------------------
export function decode(buf) {
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.subarray(3).toString('utf8');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch { return new TextDecoder('shift_jis').decode(buf); } // 青空文庫の配布 txt は Shift_JIS
}

// ---- 漢数字 → 算用数字 ------------------------------------------------------
const KD = { 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
export function kanjiToNumber(s) {
  let total = 0, cur = 0;
  for (const c of s) {
    if (c in KD) cur = cur * 10 + KD[c];
    else if (c === '十') { total += (cur || 1) * 10; cur = 0; }
    else if (c === '百') { total += (cur || 1) * 100; cur = 0; }
    else if (c === '千') { total += (cur || 1) * 1000; cur = 0; }
    else return NaN;
  }
  return total + cur;
}
const KANJI_NUM = /^[〇一二三四五六七八九十百千]+$/;

// ---- 前処理：青空文庫の記法を落とす ------------------------------------------
export function cleanAozoraText(text) {
  let lines = text.replace(/\r\n?/g, '\n').split('\n');
  // 冒頭の表題・著者名と「【テキスト中に現れる記号について】」ブロックを除く
  const dashIdx = lines.map((l, i) => /^-{20,}\s*$/.test(l) ? i : -1).filter(i => i >= 0);
  const meta = { title: lines[0]?.trim() || '', author: lines[1]?.trim() || '' };
  if (dashIdx.length >= 2) lines = lines.slice(dashIdx[1] + 1);
  else lines = lines.slice(2);
  // 末尾の底本情報を除く
  const tail = lines.findIndex(l => /^底本[：:]/.test(l));
  if (tail >= 0) lines = lines.slice(0, tail);

  const stat = { resolved: 0, unresolved: [] };
  const out = lines.map(l => {
    l = l.replace(/※［＃[^］]*］/g, (note) => resolveGaiji(note, stat)); // 外字 → Unicode（無理なら〓）
    l = l.replace(/［＃[^］]*］/g, '');   // 注記（字下げ・見出し・割り注の指定など）
    l = l.replace(/《[^》]*》/g, '');     // ルビ
    l = l.replace(/｜/g, '');             // ルビの親文字指定
    l = l.replace(/〔([^〔〕]*)〕/g, (m, s) => isLatin(s) ? accentDecompose(s) : m); // アクセント分解（欧文）
    l = l.replace(/／″＼/g, '〴〵').replace(/／＼/g, '〳〵'); // くの字点（縦書きの踊り字）
    l = l.replace(/^[\s　]+|[\s　]+$/g, ''); // 字下げの全角空白
    return l;
  });
  return { meta, lines: out, gaiji: stat.resolved + stat.unresolved.length, gaijiStat: stat };
}

// ---- 外字注記 → Unicode ---------------------------------------------------
// ※［＃「魚＋咢」、第3水準1-94-55］ ／ ※［＃濁点付き片仮名ワ、1-7-82］ ／ ※［＃「…」、U+20B9F、12-3］
// 面区点（JIS X 0213）の対応表は tools/jisx0213.json（tools/gen-jisx0213.py で生成）。
let JISX0213 = null;
const GAIJI_OVERRIDE = { '1-2-54': '｟', '1-2-55': '｠' }; // 始め/終わり二重括弧は全角形で（和文フォントで出やすい）
export function resolveGaiji(note, stat = { resolved: 0, unresolved: [] }) {
  const u = note.match(/U\+([0-9A-Fa-f]{4,6})/);
  if (u) { stat.resolved++; return String.fromCodePoint(parseInt(u[1], 16)); }
  const m = note.match(/(?:第[34]水準)?([12])-(\d{1,2})-(\d{1,2})/);
  if (m) {
    const key = `${m[1]}-${Number(m[2])}-${Number(m[3])}`;
    JISX0213 ??= JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/jisx0213.json'), 'utf8'));
    const ch = GAIJI_OVERRIDE[key] ?? JISX0213[key];
    if (ch) { stat.resolved++; return ch; }
  }
  const roman = note.match(/ローマ数字(\d+)/);
  if (roman) { stat.resolved++; return toRoman(Number(roman[1])); }
  stat.unresolved.push(note);
  return '〓';
}
function toRoman(n) {
  const t = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, r] of t) while (n >= v) { s += r; n -= v; }
  return s;
}

// ---- アクセント分解（〔the'〕 → thé）---------------------------------------
// 青空文庫の規則：` grave / ' acute / ^ circumflex / : diaeresis / ~ tilde / & ring・合字 / , cedilla / / stroke
const isLatin = (s) => /^[\x20-\x7E -ɏ《》｜]+$/.test(s) && /[A-Za-z]/.test(s);
const ACCENT = { '`': '̀', "'": '́', '^': '̂', ':': '̈', '~': '̃', '&': '̊', ',': '̧', '_': '̄' };
export function accentDecompose(s) {
  s = s.replace(/《[^》]*》|｜/g, '');
  s = s.replace(/AE&/g, 'Æ').replace(/ae&/g, 'æ').replace(/OE&/g, 'Œ').replace(/oe&/g, 'œ').replace(/s&/g, 'ß')
    .replace(/O\//g, 'Ø').replace(/o\//g, 'ø');
  // 本物のアポストロフィ（l'on, qu'il）やコロンと取り違えないよう、付く文字と後ろの文字を絞る
  return s.replace(/([A-Za-z])([`'^:~&,_])(?=([A-Za-z]?))/g, (m, c, a, next) => {
    const vowel = /[aeiouyAEIOUY]/.test(c);
    const ok =
      a === "'" ? (vowel && (!next || /[eE]/.test(c))) || (/[eE]/.test(c)) :
      a === ':' ? vowel && !!next :
      a === '~' ? vowel || /[nN]/.test(c) :
      a === ',' ? /[cC]/.test(c) && !!next :
      a === '&' ? /[aAuU]/.test(c) :
      vowel; // ` ^ _
    return ok ? (c + ACCENT[a]).normalize('NFC') : m;
  });
}

export function cleanAozoraHtml(html) {
  let gaiji = 0;
  const body = (html.match(/<div class="main_text">([\s\S]*?)<div class="bibliographical_information">/) || [, html])[1];
  const text = body
    .replace(/<rp>[\s\S]*?<\/rp>|<rt>[\s\S]*?<\/rt>/g, '')
    .replace(/<img[^>]*class="gaiji"[^>]*>/g, () => { gaiji++; return '〓'; })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const title = (html.match(/<h1 class="title">([^<]*)/) || [, ''])[1];
  const author = (html.match(/<h2 class="author">([^<]*)/) || [, ''])[1];
  return { meta: { title, author }, lines: text.split('\n').map(l => l.replace(/^[\s　]+|[\s　]+$/g, '')), gaiji };
}

// ---- 文の区切り（ブロック化のルール） ------------------------------------------
// ・地の文は「。」で1ブロック。
// ・括弧（「」『』（）など）の中の「。」では切らない → 会話文は「…。」と言った。まで1ブロック。
// ・括弧の外の「！」「？」は、直後が全角空白か行末のときだけ文末とみなす。
// ・閉じ括弧の直後に次の開き括弧が来たら、そこで切る（「…」「…」）。
// ・段落（改行）の終わりは必ずブロックの終わり。
const OPEN = '「『（(〔［【〈“≪«';
const CLOSE = '」』）)〕］】〉”≫»';
export function splitSentences(para) {
  const out = [];
  let buf = '', depth = 0;
  const chars = [...para];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i], next = chars[i + 1] ?? '';
    if (depth === 0 && buf === '' && (c === '　' || c === ' ')) continue; // 文頭の空白
    buf += c;
    if (OPEN.includes(c)) depth++;
    else if (CLOSE.includes(c)) {
      depth = Math.max(0, depth - 1);
      if (depth === 0 && OPEN.includes(next)) { out.push(buf); buf = ''; }
      // 丸括弧だけで1文になっている注記（（…。））の後ろに地の文が続くときは、そこで切る
      else if (depth === 0 && (c === '）' || c === ')') && chars[i - 1] === '。' && /^[（(]/.test(buf) && next) { out.push(buf); buf = ''; }
      continue;
    }
    if (depth > 0) continue;
    if (c === '。') {
      // 「。」の後ろに閉じ記号（）』など）が続く場合は取り込んでから切る
      while (chars[i + 1] && CLOSE.includes(chars[i + 1])) buf += chars[++i];
      out.push(buf); buf = '';
    } else if ((c === '！' || c === '？') && (next === '　' || next === '' )) {
      out.push(buf); buf = '';
    }
  }
  if (buf.trim()) out.push(buf);
  return out.map(s => s.trim()).filter(Boolean);
}

// ---- 段落 → 行 → 章ファイル ------------------------------------------------
// 原文の1行（＝段落。字下げで始まる地の文も、「で始まる会話も）の最初の文に段落の印 1 を付ける。
export function toRows(lines) {
  const rows = [];   // [ja, en] / 段落の頭は [ja, en, 1]
  const paraEnds = new Set(); // 段落の最後の行の index（章の区切り候補）
  for (const line of lines) {
    if (!line) continue;
    if (KANJI_NUM.test(line)) { // 章番号だけの行 → 見出し行
      rows.push([line, String(kanjiToNumber(line))]);
      paraEnds.add(rows.length - 1);
      continue;
    }
    let first = true;
    for (const s of splitSentences(line)) {
      // R9: 記号だけの行（「――」「……」）は1ブロックにせず、直前のブロックの末尾に付ける
      const prev = rows[rows.length - 1];
      if (/^[―─…‥・　\s]+$/.test(s) && prev && !(KANJI_NUM.test(prev[0]) && /^\d+$/.test(prev[1]))) prev[0] += s;
      else { rows.push(first ? [s, '', 1] : [s, '']); first = false; }
    }
    paraEnds.add(rows.length - 1);
  }
  return { rows, paraEnds };
}

export function toSections(rows, paraEnds, target = 40) {
  const hasHeadings = rows.some(([ja, en]) => KANJI_NUM.test(ja) && /^\d+$/.test(en));
  const sections = [];
  let cur = [];
  rows.forEach((row, i) => {
    const isHead = KANJI_NUM.test(row[0]) && /^\d+$/.test(row[1]);
    const playable = cur.filter(r => !(KANJI_NUM.test(r[0]) && /^\d+$/.test(r[1]))).length;
    if (hasHeadings && isHead && playable >= target * 0.75) { sections.push(cur); cur = []; }
    cur.push(row);
    if (!hasHeadings && paraEnds.has(i) && cur.length >= target) { sections.push(cur); cur = []; }
  });
  if (cur.length) {
    // 最後が極端に短ければ直前にくっつける
    if (sections.length && cur.length < target * 0.3) sections[sections.length - 1].push(...cur);
    else sections.push(cur);
  }
  return sections;
}

const sectionFile = sectionSource;

// 青空文庫ファイル → { meta, rows, paraEnds, gaiji, gaijiStat }（他のツールからも使う）
export function parseSource(file) {
  const raw = decode(fs.readFileSync(file));
  const isHtml = /\.x?html?$/i.test(file) || /<html/i.test(raw.slice(0, 500));
  const cleaned = isHtml ? cleanAozoraHtml(raw) : cleanAozoraText(raw);
  return { ...cleaned, ...toRows(cleaned.lines) };
}

// ---- 実行 ---------------------------------------------------------------
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const id = opt('id');
  if (!input || !id) {
    console.error('使い方: node tools/aozora-split.mjs <file.txt|file.html> --id <作品ID> [--rows 40] [--dry] [--force]');
    process.exit(1);
  }
  const { meta, rows, paraEnds, gaiji, gaijiStat } = parseSource(input);
  const sections = toSections(rows, paraEnds, Number(opt('rows', 40)));
  const outDir = path.resolve(opt('out', path.join(ROOT, 'data/works', id)));

  console.log(`表題: ${meta.title} / 著者: ${meta.author}`);
  const unresolved = gaijiStat ? gaijiStat.unresolved : [];
  console.log(`ブロック ${rows.length} 行（見出し含む） → 章ファイル ${sections.length} 個 / 外字 ${gaiji} 箇所（うち〓のまま ${gaijiStat ? unresolved.length : gaiji}）`);
  for (const n of unresolved) console.log(`  〓 ${n}  ← 手で直してください`);
  if (flag('dry')) {
    rows.slice(0, 15).forEach((r, i) => console.log(String(i + 1).padStart(3), r[0]));
    process.exit(0);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const ids = sections.map((_, i) => String(i + 1).padStart(3, '0'));
  for (const [i, rowsOf] of sections.entries()) {
    const file = path.join(outDir, `${ids[i]}.js`);
    if (fs.existsSync(file) && !flag('force')) { console.error(`${file} が既にあります（--force で上書き）`); process.exit(1); }
    fs.writeFileSync(file, sectionFile(id, ids[i], rowsOf));
  }
  console.log(`書き出し: ${path.relative(ROOT, outDir)}/001.js 〜 ${ids.at(-1)}.js`);
  console.log(`\ndata/catalog.js に追加する例:\n  { id: '${id}', icon: '📖', title: '${meta.title}', enTitle: '', author: '${meta.author}', authorEn: '', sections: range(${sections.length}) },`);
}
