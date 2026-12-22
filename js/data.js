// 作品データの読み込みと番号付け
// ------------------------------------------------------------
// 本文ファイルは参考アプリと同じ形式（window.STORY_SECTIONS['作品:章'] = {id, rows:[[日本語, 英語], …]}）。
// 通し番号は data/index.generated.js（tools/build.mjs が生成）の章ごとの行数から計算し、
// インデックスが無い・古い場合は全章を読み込んで自動で数え直す。

import { store } from './store.js';

export const catalog = Array.isArray(window.BOOKS_CATALOG) ? window.BOOKS_CATALOG : [];
const INDEX = window.BOOKS_INDEX?.works || {};

export const shelves = Array.isArray(window.BOOKS_SHELVES) ? window.BOOKS_SHELVES : [];
export const picks = window.BOOKS_PICKS?.groups?.length ? window.BOOKS_PICKS : null;

export const getWork = (id) => catalog.find(w => w.id === id) || null;

// 作者名の表示（訳者があれば添える）：チェーホフ（神西清 訳）
export const authorLine = (w) => (w.author || '') + (w.translator ? `（${w.translator} 訳）` : '');

// 読む目安の時間（分）。日本語の字数から：対訳を行き来する前提でゆっくりめ（毎分400字）
export const readingMinutes = (w) => {
  const chars = INDEX[w.id]?.chars;
  return chars ? Math.max(1, Math.round(chars / 400)) : null;
};

// 目安の時間の書き方：約12分／約2時間半
export function minutesLabel(w) {
  return aboutTime(readingMinutes(w));
}
export function aboutTime(m) {
  if (!m) return '';
  if (m < 60) return `約${m}分`;
  const h = Math.round(m / 30) / 2;
  return `約${Math.floor(h)}時間${h % 1 ? '半' : ''}`;
}
// 残りの目安（通し番号 n まで読んだとして）：「約12分」「約2時間半」
export const remainingLabel = (w, n, total) => aboutTime(Math.max(1, Math.round((readingMinutes(w) || 0) * Math.max(0, total - n + 1) / (total || 1))));

// どこまで読んだか：n＝いまの位置、far＝いちばん先まで読んだ所
export async function progressOf(w) {
  const { total } = await numbering(w);
  const n = store.position(w.id)?.n || 0, far = store.furthest(w.id);
  const done = total > 0 && far >= total;
  return { n: n || 1, far, total, done, pct: done ? 100 : total ? Math.min(99, Math.round(n / total * 100)) : 0 };
}

// 検索用にそろえる：大文字小文字・全角半角・カタカナひらがなの違いを無視する
export const foldText = (t) => String(t ?? '').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

// ---- 見出し行（漢数字だけ＋算用数字だけ）：番号・音声の対象外 ----
const KANJI_NUM = /^[〇一二三四五六七八九十百千]+$/;
export const isHeading = (ja, en) => KANJI_NUM.test(String(ja ?? '').trim()) && /^\d+$/.test(String(en ?? '').trim());

export function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export const plainEnglish = (raw) => String(raw ?? '').replace(/\*\*/g, '');
// 英語の表示：旧データの「**…**」（フレーズの印）は表示しない（読書の邪魔にならないように）
export function englishHtml(raw) {
  return escapeHtml(plainEnglish(raw));
}
export function chunksOf(raw) {
  return [...String(raw ?? '').matchAll(/\*\*(.+?)\*\*/g)].map(m => m[1].trim()).filter(Boolean);
}

// ---- スクリプト読み込み（1回だけ） ----
const loaded = new Map();
export function loadScript(src) {
  if (loaded.has(src)) return loaded.get(src);
  const p = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { loaded.delete(src); s.remove(); reject(new Error(`読み込めませんでした: ${src}`)); };
    document.head.appendChild(s);
  });
  loaded.set(src, p);
  return p;
}

export const sectionUrl = (work, sid) => `data/works/${work.id}/${sid}.js`;

async function rawSection(work, sid) {
  await loadScript(sectionUrl(work, sid));
  const sec = window.STORY_SECTIONS?.[`${work.id}:${sid}`];
  if (!sec || !Array.isArray(sec.rows)) throw new Error(`章 ${work.id}:${sid} が見つかりません`);
  return sec;
}
const countPlayable = (rows) => rows.filter(([ja, en]) => !isHeading(ja, en)).length;

// ---- 通し番号 ----
const numberingCache = new Map(); // workId -> { counts, starts, total, source }

function buildNumbering(work, counts, source) {
  const starts = {};
  let n = 0;
  for (const sid of work.sections) { starts[sid] = n + 1; n += counts[sid] || 0; }
  const value = { counts, starts, total: n, source };
  numberingCache.set(work.id, value);
  return value;
}

export async function numbering(work, { recount = false } = {}) {
  if (!recount && numberingCache.has(work.id)) return numberingCache.get(work.id);
  const idx = INDEX[work.id];
  if (!recount && idx && work.sections.every(sid => idx.sections?.[sid])) {
    const counts = Object.fromEntries(work.sections.map(sid => [sid, idx.sections[sid].count]));
    return buildNumbering(work, counts, 'index');
  }
  // インデックスが無い／古い → 全章を読んで数える
  const counts = {};
  await Promise.all(work.sections.map(async sid => {
    try { counts[sid] = countPlayable((await rawSection(work, sid)).rows); } catch (_) { counts[sid] = 0; }
  }));
  return buildNumbering(work, counts, 'computed');
}

// ---- 章の読み込み（表示用に整形） ----
export async function loadSection(work, sid) {
  const sec = await rawSection(work, sid);
  let num = await numbering(work);
  const actual = countPlayable(sec.rows);
  if (num.counts[sid] !== actual) num = await numbering(work, { recount: true }); // インデックスが古い
  const start = num.starts[sid] || 1;
  let k = 0;
  // 3つ目の要素 1 ＝原文でここから段落が始まる（段落の印がひとつもない作品は従来どおりの表示）
  const hasParas = INDEX[work.id]?.paras ?? sec.rows.some(r => r[2] === 1); // 作品単位（段落の途中だけの章もあるので）
  const items = sec.rows.map(([ja, en, p], i) => {
    if (isHeading(ja, en)) return { i, heading: true, ja: ja.trim(), en: en.trim() };
    k++;
    return { i, heading: false, ja, en, k, n: start + k - 1, p: p === 1 };
  });
  // 段落の途中から始まる章（長すぎる段落を割ったとき）：頭に「段落のつづき」と出す
  const firstText = items.find(it => !it.heading);
  const continues = hasParas && !items[0]?.heading && firstText && !firstText.p && work.sections.indexOf(sid) > 0;
  return { id: sid, items, count: actual, start, total: num.total, hasParas, continues };
}

// 通し番号 n の文がある章ID（読書位置・しおりを章の区切り直しに強くする）
export async function sectionForSerial(work, n) {
  if (!n) return null;
  const num = await numbering(work);
  return work.sections.find(sid => n >= num.starts[sid] && n < num.starts[sid] + (num.counts[sid] || 0)) || null;
}

// ---- 付属ファイル ----
export async function loadNotes(work) {
  if (!work.notes) return null;
  try { await loadScript(work.notes); } catch (_) { return null; }
  return window.BOOK_NOTES?.[work.id] || null;
}
export async function loadTitles(work) {
  if (!work.titles) return null;
  try { await loadScript(work.titles); } catch (_) { return null; }
  return window.STORY_TITLES?.[work.id] || null;
}
export const notesFirst = (work) => INDEX[work.id]?.notesFirst || {};

// ---- 表示名 ----
export function partFor(work, sid) {
  if (!work.parts?.length) return null;
  const at = work.sections.indexOf(sid);
  let found = null;
  for (const p of work.parts) if (work.sections.indexOf(p.from) <= at) found = p;
  return found;
}
export function sectionLabel(work, sid, { withPart = true } = {}) {
  if (work.sectionLabels?.[sid]) return work.sectionLabels[sid];
  const heads = INDEX[work.id]?.sections?.[sid]?.headings || [];
  const part = withPart ? partFor(work, sid) : null;
  const partShort = part ? part.ja.split(/[\s　]/)[0] : '';
  if (heads.length) {
    const body = heads.length === 1 ? heads[0] : heads.length === 2 ? `${heads[0]}・${heads[1]}` : `${heads[0]}〜${heads[heads.length - 1]}`;
    const text = work.headingUnit ? `第${body}${work.headingUnit}` : body;
    return partShort ? `${partShort} ${text}` : text;
  }
  const n = work.sections.indexOf(sid) + 1;
  return `${partShort ? partShort + ' ' : ''}${n} / ${work.sections.length}`;
}
export const sectionPreview = (work, sid) => INDEX[work.id]?.sections?.[sid]?.first || '';

// ---- オフライン保存の対象URL ----
export function workUrls(work) {
  return [
    ...work.sections.map(sid => sectionUrl(work, sid)),
    ...(work.notes ? [work.notes] : []),
    ...(work.titles ? [work.titles] : [])
  ];
}
