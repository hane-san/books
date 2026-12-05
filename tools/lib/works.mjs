// 章ファイル（data/works/<id>/NNN.js）の読み書き：ツール共通
// ------------------------------------------------------------
// 1行 = [日本語, 英語] または [日本語, 英語, 1]
//   3つ目の 1 は「原文でここから段落が始まる」の印（アプリでは1字下げ＋区切り線で表示）。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const workDir = (id) => path.join(ROOT, 'data/works', id);

const KANJI_NUM = /^[〇一二三四五六七八九十百千]+$/;
export const isHeading = (row) => KANJI_NUM.test(String(row[0]).trim()) && /^\d+$/.test(String(row[1]).trim());
export const isPara = (row) => row[2] === 1;

// 章ファイルを順に読む → [{ sid, file, rows }]
export function readWork(id) {
  const dir = workDir(id);
  const files = fs.readdirSync(dir).filter(f => /^\d{3}\.js$/.test(f)).sort();
  return files.map(f => {
    const sb = { window: {} }; vm.createContext(sb);
    vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), sb);
    const sid = f.slice(0, 3);
    const sec = sb.window.STORY_SECTIONS?.[`${id}:${sid}`];
    if (!sec) throw new Error(`${f}: window.STORY_SECTIONS['${id}:${sid}'] がありません`);
    return { sid, file: f, rows: sec.rows.map(r => [...r]) };
  });
}

export function sectionSource(id, sid, rows) {
  const body = rows.map(r => {
    const ja = JSON.stringify(r[0]), en = JSON.stringify(r[1] ?? '');
    return isPara(r) ? `[${ja},${en},1]` : `[${ja},${en}]`;
  }).join(',\n');
  return `window.STORY_SECTIONS=window.STORY_SECTIONS||{};\nwindow.STORY_SECTIONS['${id}:${sid}']={id:'${sid}',rows:[\n${body}\n]};\n`;
}

export function writeSection(id, sid, rows) {
  fs.writeFileSync(path.join(workDir(id), `${sid}.js`), sectionSource(id, sid, rows));
}

// 全章を書き直す（章の数が変わったら余ったファイルを消す）
export function writeWork(id, sections) {
  const dir = workDir(id);
  const keep = new Set();
  sections.forEach((rows, k) => {
    const sid = String(k + 1).padStart(3, '0');
    writeSection(id, sid, rows);
    keep.add(`${sid}.js`);
  });
  for (const f of fs.readdirSync(dir)) if (/^\d{3}\.js$/.test(f) && !keep.has(f)) fs.unlinkSync(path.join(dir, f));
  return sections.length;
}
