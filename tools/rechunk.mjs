#!/usr/bin/env node
// 章（ページ）の切れ目を段落の切れ目へ寄せる
// ------------------------------------------------------------
//   node tools/rechunk.mjs <作品ID>... [--write]
//   node tools/rechunk.mjs --all [--write]
//   node tools/rechunk.mjs <作品ID> --resplit [--rows 26] [--write]
//
// 段落の途中で章が切れている箇所だけを、いちばん近い段落の頭（または見出し行）へずらす。
// 章の数は変えないので、章ID・parts・sectionLabels・catalog の sections はそのまま使える。
// 読書位置としおりは通し番号でも覚えているので、行が隣の章へ移っても同じ文に戻れる。
// 段落の印（[ja, en, 1]）のない作品は何もしない（先に tools/paras.mjs で付ける）。
//
// --resplit : 段落が長くて「ずらす」だけでは足りない作品向け。段落の切れ目だけで章を作り直す
//             （章の数が変わる → data/catalog.js の sections: range(N) も書き換える）。
//             parts / sectionLabels / titles を使う作品には使わない（章IDがずれるため）。
import fs from 'node:fs';
import path from 'node:path';
import { readWork, writeSection, isHeading, isPara, ROOT } from './lib/works.mjs';

const args = process.argv.slice(2);
const write = args.includes('--write');
const resplit = args.includes('--resplit');
const optRows = (() => { const i = args.indexOf('--rows'); return i >= 0 ? Number(args[i + 1]) : 0; })();
let ids = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--rows');
if (args.includes('--all')) ids = fs.readdirSync(path.join(ROOT, 'data/works')).filter(d => fs.existsSync(path.join(ROOT, 'data/works', d, '001.js')));
if (!ids.length) { console.error('使い方: node tools/rechunk.mjs <作品ID>... | --all [--write]'); process.exit(1); }

// その行の手前で章を切ってよいか：段落の頭か見出し行。ただし見出しの直後の行は不可（見出しと本文を離さない）
const okBefore = (rows, j) => {
  const r = rows[j];
  if (!r) return false;
  if (isHeading(r)) return true;
  return isPara(r) && !(j > 0 && isHeading(rows[j - 1]));
};

for (const id of ids) {
  const secs = readWork(id);
  const all = secs.flatMap(s => s.rows);
  if (!all.some(isPara)) { console.log(`${id}: 段落の印なし（スキップ）`); continue; }
  if (resplit) { doResplit(id, secs, all); continue; }
  // 章の切れ目（各章の最初の行の、全体での位置）
  const starts = [];
  let pos = 0;
  for (const s of secs) { starts.push(pos); pos += s.rows.length; }
  const moved = [];
  for (let k = 1; k < starts.length; k++) {
    const b = starts[k];
    if (okBefore(all, b)) continue;
    const lo = starts[k - 1] + 1, hi = (k + 1 < starts.length ? starts[k + 1] : all.length) - 1;
    let back = -1, fwd = -1;
    for (let j = b - 1; j >= lo; j--) if (okBefore(all, j)) { back = j; break; }
    for (let j = b + 1; j <= hi; j++) if (okBefore(all, j)) { fwd = j; break; }
    let to = -1;
    if (back >= 0 && fwd >= 0) to = (b - back) <= (fwd - b) ? back : fwd;
    else to = back >= 0 ? back : fwd;
    if (to < 0) { moved.push(`${secs[k].sid}: 近くに段落の頭なし（そのまま）`); continue; }
    starts[k] = to;
    moved.push(`${secs[k].sid}: ${to < b ? '前へ' : '後ろへ'} ${Math.abs(to - b)} 行`);
  }
  console.log(`${id}: 章 ${secs.length} / 動かした切れ目 ${moved.filter(m => /行$/.test(m)).length}`);
  for (const m of moved) console.log('   ' + m);
  if (write && moved.length) {
    secs.forEach((s, k) => writeSection(id, s.sid, all.slice(starts[k], k + 1 < starts.length ? starts[k + 1] : all.length)));
    console.log('   書き込みました');
  }
}

function doResplit(id, secs, all) {
  const catPath = path.join(ROOT, 'data/catalog.js');
  const cat = fs.readFileSync(catPath, 'utf8');
  const entry = cat.match(new RegExp(`\\{[^{}]*id:\\s*'${id}'[^{}]*\\}`));
  if (!entry) { console.log(`${id}: catalog に見つかりません`); return; }
  if (/parts:|sectionLabels:|titles:/.test(entry[0])) { console.log(`${id}: parts / sectionLabels / titles があるので --resplit は使えません`); return; }
  const target = optRows || Math.round(all.length / secs.length);
  const out = [];
  let cur = [];
  all.forEach((r, j) => {
    if (cur.length >= target && okBefore(all, j)) { out.push(cur); cur = []; }
    cur.push(r);
  });
  if (cur.length) {
    if (out.length && cur.length < target * 0.35) out[out.length - 1].push(...cur);
    else out.push(cur);
  }
  // 1つの段落が長すぎて章が目安の3倍を超えるときだけ、段落の中でも会話の切れ目（「の前）で割る。
  // アプリは段落の途中から始まる章の頭に「段落のつづき」と表示する。
  for (let k = 0; k < out.length; k++) {
    const c = out[k];
    if (c.length <= target * 3) continue;
    const pieces = Math.round(c.length / target);
    const want = Math.round(c.length / pieces);
    let best = -1, bestScore = Infinity;
    for (let j = Math.round(want * 0.6); j <= Math.min(c.length - Math.round(want * 0.6), Math.round(want * 1.6)); j++) {
      const r = c[j], prev = c[j - 1];
      if (isHeading(r) || isHeading(prev)) continue;
      const talk = /^[「『]/.test(r[0]) || /[」』]$/.test(prev[0]);
      const score = Math.abs(j - want) + (isPara(r) ? -1000 : talk ? 0 : want); // 段落の頭＞会話の切れ目＞ただの文
      if (score < bestScore) { bestScore = score; best = j; }
    }
    if (best > 0) { out.splice(k, 1, c.slice(0, best), c.slice(best)); k--; }
  }
  const sizes = out.map(c => c.length);
  console.log(`${id}: 章 ${secs.length} → ${out.length}（目安 ${target} 行 / 実際 ${Math.min(...sizes)}〜${Math.max(...sizes)} 行）`);
  if (!write) return;
  const dir = path.join(ROOT, 'data/works', id);
  for (const f of fs.readdirSync(dir)) if (/^\d{3}\.js$/.test(f)) fs.unlinkSync(path.join(dir, f));
  out.forEach((rows, k) => writeSection(id, String(k + 1).padStart(3, '0'), rows));
  const fixed = entry[0].replace(/sections:\s*range\(\d+\)/, `sections: range(${out.length})`);
  if (fixed === entry[0] && !/sections:\s*range\(/.test(entry[0])) console.log('   ※ catalog の sections を手で直してください');
  fs.writeFileSync(catPath, cat.replace(entry[0], fixed));
  console.log('   書き込みました（catalog の sections も更新）');
}
