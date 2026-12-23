// 青空文庫 → 1文1行（docs/conversion-rules.md の R1〜R10）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitSentences, toRows, toSections, kanjiToNumber } from '../../tools/aozora-split.mjs';
import { isHeading, readWork } from '../../tools/lib/works.mjs';
import { loadCatalog } from '../helpers/data.mjs';

const CASES = [
  ['R1 地の文は「。」で切る', 'メロスは激怒した。必ず除かねばならぬ。', ['メロスは激怒した。', '必ず除かねばならぬ。']],
  ['R2・R3 会話の中では切らず、受けまで含める', '「おどろいた。国王は乱心か。」とメロスは言った。', ['「おどろいた。国王は乱心か。」とメロスは言った。']],
  ['R4 「！」は全角空白か行末の前だけ', 'ああ、神々も照覧あれ！　濁流にも負けぬ。待て！と叫んだ。', ['ああ、神々も照覧あれ！', '濁流にも負けぬ。', '待て！と叫んだ。']],
  ['R5 会話が続いたら切る', '「はい。」「では。」', ['「はい。」', '「では。」']],
  ['R10 丸括弧だけの注記の後ろで切る', '（火薬を売る店をきいていた。）ヴォローヂャは黙った。', ['（火薬を売る店をきいていた。）', 'ヴォローヂャは黙った。']]
];
for (const [name, para, expected] of CASES) test(name, () => assert.deepEqual(splitSentences(para), expected));

test('R8・R9 章番号は見出し行に、記号だけの行は前の文に付ける', () => {
  const { rows } = toRows(['一', '夜ふけ。', '――', '子守の娘。']);
  assert.deepEqual(rows, [['一', '1'], ['夜ふけ。――', '', 1], ['子守の娘。', '', 1]]);
});

test('漢数字の読みかた', () => {
  for (const [s, n] of [['十', 10], ['二十三', 23], ['百八', 108], ['一二〇', 120], ['千九十', 1090]]) assert.equal(kanjiToNumber(s), n);
});

test('文に分けても、章に分けても、本文の字は1つも減らない（全作品で）', () => {
  for (const work of loadCatalog()) {
    const rows = readWork(work.id).flatMap(s => s.rows);
    for (const [ja] of rows) assert.equal(splitSentences(ja).join('').replace(/[\s　]/g, ''), ja.replace(/[\s　]/g, ''), work.id);
    const paraEnds = new Set(rows.map((_, i) => i).filter(i => !rows[i + 1] || rows[i + 1][2] === 1 || isHeading(rows[i + 1])));
    assert.deepEqual(toSections(rows, paraEnds).flat(), rows, work.id);
  }
});
