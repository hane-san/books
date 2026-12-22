#!/usr/bin/env node
// データ検証 + 目次インデックス生成 + Service Worker の版数更新
// ------------------------------------------------------------
//   node tools/build.mjs           … 検証して data/index.generated.js と sw.js を更新
//   node tools/build.mjs --check   … 検証だけ（ファイルは書かない。エラーがあれば exit 1）
//
// 生成するもの
//   data/index.generated.js : 作品ごとの総ブロック数、章ごとの行数・通し番号の起点・
//                             見出し・冒頭文プレビュー、メモ項目の初登場番号
//   sw.js                   : VERSION（全ファイルのハッシュ）と事前キャッシュ一覧
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_ONLY = process.argv.includes('--check');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

// ---- 見出し行の判定（参考アプリと同じルール） ----------------------------
// 日本語が漢数字だけ、英語が算用数字だけの行は「章番号の見出し」。音声・番号の対象外。
const KANJI_NUM = /^[〇一二三四五六七八九十百千]+$/;
export const isHeading = (ja, en) => KANJI_NUM.test(String(ja).trim()) && /^\d+$/.test(String(en).trim());

// ---- イギリス英語チェック（警告のみ） ----------------------------------
const US_SPELLINGS = [
  [/\bcolor/i, 'colour'], [/\bfavor/i, 'favour'], [/\bhonor/i, 'honour'], [/\bneighbor/i, 'neighbour'],
  [/\bbehavior/i, 'behaviour'], [/\blabor\b/i, 'labour'], [/\bharbor/i, 'harbour'], [/\bhumor\b/i, 'humour'],
  [/\bcenter/i, 'centre'], [/\btheater/i, 'theatre'], [/\bmeters?\b/i, 'metre(s)'], [/\bkilometers?\b/i, 'kilometre(s)'],
  [/\btraveled|\btraveling|\btraveler/i, 'travelled/travelling/traveller'], [/\bgray\b/i, 'grey'],
  [/\brealiz/i, 'realis-'], [/\brecogniz/i, 'recognis-'], [/\bapologiz/i, 'apologis-'], [/\borganiz/i, 'organis-'],
  [/\bcriticiz/i, 'criticis-'], [/\bemphasiz/i, 'emphasis-'], [/\bdefense\b/i, 'defence'], [/\boffense\b/i, 'offence'],
  [/\bjewelry/i, 'jewellery'], [/\bcanceled|\bcanceling/i, 'cancelled/cancelling'], [/\bpajamas/i, 'pyjamas'],
  [/\bmom\b/i, 'mum'], [/\bfall\b(?= (?:of the year|season))/i, 'autumn']
];

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

// ---- ファイル読み込み（ブラウザ用の window.* 代入スクリプトを vm で実行） ----
function runScript(file, sandbox) {
  const code = fs.readFileSync(file, 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
}

const sandbox = { window: {} };
vm.createContext(sandbox);
runScript(path.join(ROOT, 'data/catalog.js'), sandbox);
const catalog = sandbox.window.BOOKS_CATALOG;
if (!Array.isArray(catalog)) {
  console.error('data/catalog.js: window.BOOKS_CATALOG が配列ではありません');
  process.exit(1);
}

// おすすめ（BOOKS_PICKS）の作品 id がカタログにあるか
const picks = sandbox.window.BOOKS_PICKS;
if (picks) {
  const ids = new Set(catalog.map(w => w.id));
  for (const g of picks.groups || []) for (const it of g.items || []) {
    if (!ids.has(it.id)) err('[picks]', `${it.id} がカタログにありません`);
    if (!it.why) err('[picks]', `${it.id} に why がありません`);
  }
}

const index = { works: {} };
const seenIds = new Set();

for (const work of catalog) {
  const W = `[${work.id}]`;
  if (!/^[a-z0-9-]+$/.test(work.id || '')) err(W, 'id は英小文字・数字・ハイフンのみ');
  if (seenIds.has(work.id)) err(W, 'id が重複しています');
  seenIds.add(work.id);
  for (const k of ['title', 'enTitle', 'sections']) if (!work[k]) err(W, `${k} がありません`);
  if (!Array.isArray(work.sections) || !work.sections.length) continue;

  const out = { total: 0, chars: 0, sections: {} };
  const firstSeen = []; // 全行（メモの初登場番号の計算用） [serial, ja, en]
  let serial = 0;

  for (const sid of work.sections) {
    const S = `${W} ${sid}`;
    const file = path.join(ROOT, 'data/works', work.id, `${sid}.js`);
    if (!fs.existsSync(file)) { err(S, `${rel(file)} がありません`); continue; }
    try { runScript(file, sandbox); } catch (e) { err(S, `読み込み失敗: ${e.message}`); continue; }
    const sec = sandbox.window.STORY_SECTIONS?.[`${work.id}:${sid}`];
    if (!sec || !Array.isArray(sec.rows)) { err(S, `window.STORY_SECTIONS['${work.id}:${sid}'] が見つかりません`); continue; }

    let count = 0;
    let first = '';
    const headings = [];
    sec.rows.forEach((row, i) => {
      const R = `${S} #${i}`;
      if (!Array.isArray(row) || row.length < 2 || typeof row[0] !== 'string' || typeof row[1] !== 'string') {
        err(R, '行は [日本語, 英語] の2要素の配列にしてください');
        return;
      }
      const [ja, en] = row;
      if (row.length > 2 && row[2] !== 1) err(R, '3つ目の要素は段落の印 1 だけです（[日本語, 英語, 1]）');
      if (row[2] === 1) out.paras = true;
      if (isHeading(ja, en)) { headings.push(ja.trim()); return; }
      count++; serial++;
      out.chars += ja.replace(/[\s　「」『』（）、。！？…―]/g, '').length;
      if (!first) first = ja.trim();
      firstSeen.push([serial, ja, en]);
      if (!ja.trim()) warn(R, '日本語が空です');
      if (!en.trim()) warn(R, '英語が空です（未翻訳）');
      if ((en.match(/\*\*/g) || []).length % 2) err(R, '太字 ** の数が奇数です');
      if (/\.{4,}/.test(en)) warn(R, 'ドットが4つ以上あります（... までに）');
      for (const [re, uk] of US_SPELLINGS) {
        const m = en.replace(/\*\*/g, '').match(re);
        if (m) warn(R, `米式つづり？ "${m[0]}" → ${uk}`);
      }
    });

    out.sections[sid] = {
      count,
      start: serial - count + 1, // この章の最初のブロックの通し番号
      headings,
      first: first.length > 42 ? first.slice(0, 41) + '…' : first
    };
  }
  out.total = serial;

  // メモ（人名辞典など）の検証と初登場番号の自動計算
  if (work.notes) {
    const nfile = path.join(ROOT, work.notes);
    if (!fs.existsSync(nfile)) err(W, `notes ファイル ${work.notes} がありません`);
    else {
      try {
        runScript(nfile, sandbox);
        const notes = sandbox.window.BOOK_NOTES?.[work.id];
        if (!notes || !Array.isArray(notes.groups)) err(W, `window.BOOK_NOTES['${work.id}'].groups がありません`);
        else {
          out.notesFirst = {};
          for (const g of notes.groups) {
            for (const item of g.items || []) {
              if (!item.ja) { err(W, `notes: ja のない項目があります（${g.label}）`); continue; }
              const keys = [item.ja, ...(item.aliases || [])].filter(Boolean);
              const hit = firstSeen.find(([, ja, en]) => keys.some(k => ja.includes(k) || en.replace(/\*\*/g, '').includes(k)));
              if (hit) out.notesFirst[item.ja] = hit[0];
              else if (item.from == null) warn(W, `notes: 「${item.ja}」が本文に見つかりません（aliases を確認）`);
            }
          }
        }
      } catch (e) { err(W, `notes 読み込み失敗: ${e.message}`); }
    }
  }
  if (work.titles && !fs.existsSync(path.join(ROOT, work.titles))) err(W, `titles ファイル ${work.titles} がありません`);

  index.works[work.id] = out;
}

// ---- 版数（全ファイルのハッシュ） ---------------------------------------
const SHELL = [
  './', 'index.html', 'manifest.webmanifest',
  ...fs.readdirSync(path.join(ROOT, 'css')).filter(f => f.endsWith('.css')).sort().map(f => `css/${f}`),
  ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort().map(f => `js/${f}`),
  'data/catalog.js', 'data/index.generated.js',
  'assets/icons/icon-192.png', 'assets/icons/icon-maskable-192.png', 'assets/icons/apple-touch-icon.png', 'assets/icons/favicon-64.png'
];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : [p];
  });
}
const hash = crypto.createHash('sha1');
const hashed = [
  ...SHELL.filter(f => f !== './' && f !== 'data/index.generated.js').map(f => path.join(ROOT, f)),
  ...walk(path.join(ROOT, 'data/works'))
].sort();
for (const f of hashed) if (fs.existsSync(f)) hash.update(rel(f)).update(fs.readFileSync(f));
hash.update(JSON.stringify(index));
const VERSION = hash.digest('hex').slice(0, 10);
index.version = VERSION;

// ---- 出力 ---------------------------------------------------------------
for (const w of warnings.slice(0, 60)) console.warn('WARN ', w);
if (warnings.length > 60) console.warn(`WARN  …ほか ${warnings.length - 60} 件`);
for (const e of errors) console.error('ERROR', e);

const totals = Object.entries(index.works).map(([id, w]) => `${id}:${w.total}`).join('  ');
console.log(`\n作品 ${catalog.length} / ブロック ${totals}`);
console.log(`警告 ${warnings.length} 件 / エラー ${errors.length} 件 / version ${VERSION}`);

if (errors.length) process.exit(1);
if (CHECK_ONLY) process.exit(0);

const header = '// 自動生成ファイル: node tools/build.mjs で更新。手で編集しないでください。\n';
fs.writeFileSync(path.join(ROOT, 'data/index.generated.js'),
  `${header}window.BOOKS_INDEX=${JSON.stringify(index)};\n`);

const swPath = path.join(ROOT, 'sw.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${VERSION}';`);
sw = sw.replace(/\/\* PRECACHE:START \*\/[\s\S]*?\/\* PRECACHE:END \*\//,
  `/* PRECACHE:START */${JSON.stringify(SHELL, null, 2)}/* PRECACHE:END */`);
fs.writeFileSync(swPath, sw);
console.log('書き出し: data/index.generated.js, sw.js');
