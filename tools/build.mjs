#!/usr/bin/env node
// データ検証 + 目次インデックス生成 + Service Worker の版数更新
// ------------------------------------------------------------
//   node tools/build.mjs           … 検証して data/index.generated.js と sw.js を更新
//   node tools/build.mjs --check   … 検証だけ（ファイルは書かない。エラーか、生成ファイルが古ければ exit 1）
//
// 生成するもの
//   data/index.generated.js : 作品ごとの総ブロック数、章ごとの行数・通し番号の起点・
//                             見出し・冒頭文プレビュー、メモ項目の初登場番号
//   sw.js                   : VERSION（全ファイルのハッシュ）と事前キャッシュ一覧
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { isHeading } from '../js/text.js';
import { ROOT } from './lib/works.mjs';
import { usSpellings } from './lib/spelling.mjs';

const CHECK_ONLY = process.argv.includes('--check');
const at = (...p) => path.join(ROOT, ...p);

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

// ---- ファイル読み込み（ブラウザ用の window.* 代入スクリプトを vm で実行） ----
const sandbox = vm.createContext({ window: {} });
const runScript = (file) => vm.runInContext(fs.readFileSync(at(file), 'utf8'), sandbox, { filename: file });
// 読めたら window の中身を、読めなければエラーを記録して null を返す
function readData(where, file, pick) {
  if (!fs.existsSync(at(file))) { err(where, `${file} がありません`); return null; }
  try { runScript(file); } catch (e) { err(where, `${file} の読み込み失敗: ${e.message}`); return null; }
  return pick(sandbox.window) ?? null;
}

// ============================================================
// カタログ
// ============================================================
function checkCatalog(catalog) {
  const seen = new Set();
  for (const work of catalog) {
    const W = `[${work.id}]`;
    if (!/^[a-z0-9-]+$/.test(work.id || '')) err(W, 'id は英小文字・数字・ハイフンのみ');
    if (seen.has(work.id)) err(W, 'id が重複しています');
    seen.add(work.id);
    for (const k of ['title', 'enTitle']) if (!work[k]) err(W, `${k} がありません`);
    if (!Array.isArray(work.sections) || !work.sections.length) err(W, 'sections がありません');
    if (work.titles && !fs.existsSync(at(work.titles))) err(W, `titles ファイル ${work.titles} がありません`);
  }
  return seen;
}

// おすすめ（BOOKS_PICKS）の作品 id がカタログにあるか
function checkPicks(picks, ids) {
  for (const it of (picks?.groups || []).flatMap(g => g.items || [])) {
    if (!ids.has(it.id)) err('[picks]', `${it.id} がカタログにありません`);
    if (!it.why) err('[picks]', `${it.id} に why がありません`);
  }
}

// ============================================================
// 本文
// ============================================================
// 1行の形と中身を調べる。使える行なら true
function checkRow(where, row) {
  if (!Array.isArray(row) || typeof row[0] !== 'string' || typeof row[1] !== 'string') {
    err(where, '行は [日本語, 英語] の2要素の配列にしてください');
    return false;
  }
  const [ja, en, mark] = row;
  if (row.length > 2 && mark !== 1) err(where, '3つ目の要素は段落の印 1 だけです（[日本語, 英語, 1]）');
  if (isHeading(ja, en)) return true;
  if (!ja.trim()) warn(where, '日本語が空です');
  if (!en.trim()) warn(where, '英語が空です（未翻訳）');
  if (en.includes('**')) err(where, '太字の印 ** は付けません');
  if (/\.{4,}/.test(en)) warn(where, 'ドットが4つ以上あります（... までに）');
  for (const [found, uk] of usSpellings(en)) warn(where, `米式つづり？ "${found}" → ${uk}`);
  return true;
}

const PREVIEW = 42; // 目次に出す冒頭文の長さ
const preview = (text) => text.length > PREVIEW ? `${text.slice(0, PREVIEW - 1)}…` : text;
const readingChars = (ja) => ja.replace(/[\s　「」『』（）、。！？…―]/g, '').length;

function indexWork(work) {
  const out = { total: 0, chars: 0, sections: {} };
  const sentences = []; // [通し番号, 日本語, 英語]（メモの初登場番号の計算用）
  for (const sid of work.sections || []) {
    const where = `[${work.id}] ${sid}`;
    const sec = readData(where, `data/works/${work.id}/${sid}.js`, w => w.STORY_SECTIONS?.[`${work.id}:${sid}`]);
    if (!Array.isArray(sec?.rows)) { err(where, `window.STORY_SECTIONS['${work.id}:${sid}'] が見つかりません`); continue; }
    const rows = sec.rows.filter((row, i) => checkRow(`${where} #${i}`, row));
    const headings = rows.filter(([ja, en]) => isHeading(ja, en)).map(([ja]) => ja.trim());
    const body = rows.filter(([ja, en]) => !isHeading(ja, en));
    if (rows.some(r => r[2] === 1)) out.paras = true;
    out.chars += body.reduce((sum, [ja]) => sum + readingChars(ja), 0);
    out.sections[sid] = { count: body.length, start: sentences.length + 1, headings, first: preview(body.map(([ja]) => ja.trim()).find(Boolean) || '') };
    for (const [ja, en] of body) sentences.push([sentences.length + 1, ja, en]);
  }
  out.total = sentences.length;
  if (work.notes) out.notesFirst = notesFirst(work, sentences);
  return out;
}

// メモ（人名辞典など）の各項目が、本文のどこで初めて出てくるか
function notesFirst(work, sentences) {
  const W = `[${work.id}]`;
  const notes = readData(W, work.notes, w => w.BOOK_NOTES?.[work.id]);
  if (!Array.isArray(notes?.groups)) { err(W, `window.BOOK_NOTES['${work.id}'].groups がありません`); return {}; }
  const first = {};
  for (const g of notes.groups) for (const item of g.items || []) {
    if (!item.ja) { err(W, `notes: ja のない項目があります（${g.label}）`); continue; }
    const names = [item.ja, ...(item.aliases || [])].filter(Boolean);
    const hit = sentences.find(([, ja, en]) => names.some(k => ja.includes(k) || en.includes(k)));
    if (hit) first[item.ja] = hit[0];
    else if (item.from == null) warn(W, `notes: 「${item.ja}」が本文に見つかりません（aliases を確認）`);
  }
  return first;
}

// ============================================================
// 事前キャッシュの一覧と版数（全ファイルのハッシュ）
// ============================================================
const filesIn = (dir, ext) => fs.readdirSync(at(dir)).filter(f => f.endsWith(ext)).sort().map(f => `${dir}/${f}`);
const INDEX_FILE = 'data/index.generated.js';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', ...filesIn('css', '.css'), ...filesIn('js', '.js'), 'data/catalog.js', INDEX_FILE,
  'assets/icons/icon-192.png', 'assets/icons/icon-maskable-192.png', 'assets/icons/apple-touch-icon.png', 'assets/icons/favicon-64.png'
];

function versionOf(index) {
  const works = fs.readdirSync(at('data/works'), { recursive: true, withFileTypes: true })
    .filter(d => d.isFile()).map(d => path.relative(ROOT, path.join(d.parentPath, d.name)).split(path.sep).join('/'));
  const hash = crypto.createHash('sha1');
  for (const f of [...SHELL.filter(x => x !== './' && x !== INDEX_FILE), ...works].sort()) hash.update(f).update(fs.readFileSync(at(f)));
  return hash.update(JSON.stringify(index)).digest('hex').slice(0, 10);
}

function serviceWorker(version) {
  return fs.readFileSync(at('sw.js'), 'utf8')
    .replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`)
    .replace(/\/\* PRECACHE:START \*\/[\s\S]*?\/\* PRECACHE:END \*\//, `/* PRECACHE:START */${JSON.stringify(SHELL, null, 2)}/* PRECACHE:END */`);
}

// ============================================================
// 実行
// ============================================================
const catalog = readData('[catalog]', 'data/catalog.js', w => w.BOOKS_CATALOG) || [];
checkPicks(sandbox.window.BOOKS_PICKS, checkCatalog(catalog));
const works = Object.fromEntries(catalog.map(work => [work.id, indexWork(work)]));
const version = versionOf({ works });

const outputs = {
  [INDEX_FILE]: `// 自動生成ファイル: node tools/build.mjs で更新。手で編集しないでください。\nwindow.BOOKS_INDEX=${JSON.stringify({ works, version })};\n`,
  'sw.js': serviceWorker(version)
};
const stale = Object.keys(outputs).filter(f => !fs.existsSync(at(f)) || fs.readFileSync(at(f), 'utf8') !== outputs[f]);
if (CHECK_ONLY) for (const f of stale) err(f, '古いままです。node tools/build.mjs を実行してください');

for (const w of warnings.slice(0, 60)) console.warn('WARN ', w);
if (warnings.length > 60) console.warn(`WARN  …ほか ${warnings.length - 60} 件`);
for (const e of errors) console.error('ERROR', e);
const sentences = Object.values(works).reduce((sum, w) => sum + w.total, 0);
console.log(`作品 ${catalog.length} / 文 ${sentences} / 警告 ${warnings.length} 件 / エラー ${errors.length} 件 / version ${version}`);

if (errors.length) process.exit(1);
if (!CHECK_ONLY) {
  for (const f of stale) fs.writeFileSync(at(f), outputs[f]);
  console.log(stale.length ? `書き出し: ${stale.join(', ')}` : '生成ファイルは最新です');
}
