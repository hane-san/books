// 文庫本の表紙
// ------------------------------------------------------------
// ・地の色は作家ごとに決める（文庫の背表紙のように、同じ作家なら同じ色）
// ・模様は棚ごと（ロシア＝雪、ヨーロッパ＝縞、アジア＝波、日本＝市松、長編＝帯）
// ・絵は catalog.js の icon。形と大きさは css/base.css の .cover
import { escapeHtml } from './data.js';

// 白い文字が読める濃さの色だけを使う
const AUTHOR_COLOURS = {
  'チェーホフ': '#2f5f80', 'ゴーゴリ': '#6a4d38', 'ツルゲーネフ': '#66702f', 'ドストエフスキー': '#7d2f30',
  'ガルシン': '#356b55', 'ソログープ': '#5a4b78', 'アンドレーエフ': '#8a5626',
  'カフカ': '#3b414c', 'モーパッサン': '#a1463a', 'アンデルセン': '#256a80',
  '釈尊（伝）': '#96650f', '孔子と門人': '#346049', '司馬遷': '#7d3a28', 'オマル・ハイヤーム': '#176868',
  '瞿佑': '#8d3757', '蒲松齢': '#4e6234', 'タゴール': '#a65331', '魯迅': '#96302b', '李孝石': '#6c5c93',
  '森鴎外': '#31566e', '芥川龍之介': '#b03a2e', '宮沢賢治': '#1d4f8f', '梶井基次郎': '#8a680a',
  '太宰治': '#2c2c36', '中島敦': '#a25a17', '新美南吉': '#b05c22',
  'シェークスピア': '#7a2542', '柳田國男': '#45683a', '夏目漱石': '#b4472c'
};
const FALLBACK = ['#2f5f80', '#7d2f30', '#356b55', '#5a4b78', '#8a5626', '#176868', '#8d3757', '#45683a'];
const PATTERNS = { ru: 'snow', eu: 'stripe', as: 'wave', jp: 'check', long: 'band' };

function colourOf(work) {
  if (AUTHOR_COLOURS[work.author]) return AUTHOR_COLOURS[work.author];
  let h = 0;
  for (const c of work.author || work.id) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return FALLBACK[h % FALLBACK.length];
}

// 長い題は 2〜3 行に割る（言葉の切れ目で、いちばん長い行がなるべく短くなるように）
function titleLines(title) {
  const c = [...title];
  if (c.length <= 7) return [title];
  const kind = (x) => /[ァ-ヶー]/.test(x) ? 'k' : /[ぁ-ん]/.test(x) ? 'h' : 'j';
  const cuts = []; // 切ってよい場所：「・」の後、助詞などのひらがなから漢字・カタカナへ変わる所
  for (let i = 2; i <= c.length - 2; i++) if (c[i - 1] === '・' || (kind(c[i - 1]) === 'h' && kind(c[i]) !== 'h')) cuts.push(i);
  const slice = (at) => [0, ...at].map((a, i) => c.slice(a, at[i]).join('').replace(/・$/, ''));
  const longest = (at) => Math.max(...slice(at).map(l => [...l].length));
  const options = [...cuts.map(a => [a]), ...(c.length > 12 ? cuts.flatMap(a => cuts.filter(b => b > a).map(b => [a, b])) : [])];
  if (!options.length) options.push([Math.ceil(c.length / 2)]);
  return slice(options.sort((a, b) => longest(a) - longest(b) || a.length - b.length)[0]);
}
// 字の大きさ（em。1em＝表紙の幅の1/10）
function titleSize(lines) {
  const n = Math.max(...lines.map(l => [...l].length));
  if (lines.length > 1) return Math.min(1.7, 8.9 / n).toFixed(2); // 左下の絵にかからない長さまで
  return n <= 3 ? 2.3 : n <= 5 ? 1.95 : 1.62;
}

// size: 's'（一覧）／'m'（続き・おすすめ）／'l'（作品紹介）
export function coverHtml(work, size = 'm') {
  const lines = titleLines(work.title);
  return `<span class="cover ${size}" data-pat="${PATTERNS[work.shelf] || 'stripe'}" style="--c:${colourOf(work)};--ts:${titleSize(lines)}em" aria-hidden="true">`
    + `<span class="cv-title">${lines.map(escapeHtml).join('<br>')}</span><span class="cv-mark">${escapeHtml(work.icon || '📖')}</span></span>`;
}
