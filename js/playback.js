// 読み上げの流れ：1文を読む・続けて読む・前後の文・再生の操作の表示（声そのものは speech.js）
import { CONFIG } from './config.js';
import { store } from './store.js';
import { speech } from './speech.js';
import { plainEnglish } from './text.js';
import { $, toast } from './ui.js';
import {
  reader, showSection, prevSectionId, nextSectionId, scrollToIndex, nextPlayable, playableAtOrAfter, lastPlayable
} from './reader.js';

export const playback = {
  idx: -1,       // いま鳴っている行（-1＝鳴っていない）
  flow: false,   // いまの再生を次の文へ続けるか
  get on() { return this.idx >= 0; }
};
let cursor = -1;       // 最後に読み上げた行（止めたあとの「前の文・次の文」の起点）
let token = 0;         // 再生のたびに進む。古い再生の知らせを捨てるため
let idleTimer = 0;
let settings = store.settings();

reader.hooks.onLeavePage.push(() => { stopPlayback(); cursor = -1; });

export function applyPlaybackSettings(s) {
  settings = s;
  speech.setRate(s.rate);
  speech.setVoice(s.voice);
  syncPlayer();
}

function setPlaying(idx) {
  reader.rows.forEach((el, j) => el.classList.toggle('playing', j === idx));
  playback.idx = idx;
  if (idx >= 0) cursor = idx;
  markWord(null);
  syncPlayer();
}

// 再生の操作（前の文・停止・次の文・速さ・連続）。鳴り終わってもしばらく残し、続けて次の文を押せるようにする
export function syncPlayer() {
  const { on } = playback;
  document.body.classList.toggle('is-playing', on);
  const box = $('#player');
  clearTimeout(idleTimer);
  if (on) box.hidden = false;
  else idleTimer = setTimeout(() => { box.hidden = true; }, cursor >= 0 ? CONFIG.speech.playerLingerMs : 0);
  box.querySelector('.pl-flow').setAttribute('aria-pressed', String(on ? playback.flow : !!settings.continuous));
  $('#plRate').textContent = Number(settings.rate).toFixed(1);
  $('.nav-play').setAttribute('aria-label', on ? '読み上げを止める' : 'ここから続けて読み上げ');
}

// 読み上げている単語に下線（CSS Custom Highlight。対応していない端末では何もしない）
const canMark = typeof Highlight === 'function' && !!CSS.highlights;
function markWord(at) {
  if (!canMark) return;
  const node = at && settings.wordMark ? reader.rows[at.idx]?.querySelector('.cell.en .tx')?.firstChild : null;
  if (!node || at.end > node.length) { CSS.highlights.delete('spoken'); return; }
  const r = new Range();
  r.setStart(node, at.start); r.setEnd(node, at.end);
  CSS.highlights.set('spoken', new Highlight(r));
}

export function stopPlayback() {
  token++;
  speech.stop();
  setPlaying(-1);
}

// idx の行の英語を読む。flow＝true なら読み終えたら次の行へ（章をまたいでも続ける）
export function playIndex(idx, { scroll = false, rate = null, flow = playback.flow } = {}) {
  idx = playableAtOrAfter(idx);
  if (!reader.sec || idx < 0) return;
  const mine = ++token;
  playback.flow = flow;
  if (scroll) autoScrollTo(idx);
  setPlaying(idx);
  speech.speak(plainEnglish(reader.sec.items[idx].en), {
    rate,
    onword: (start, end) => { if (mine === token) markWord({ idx, start, end }); },
    onend: (done) => {
      if (mine !== token) return;
      if (!done || !playback.flow) { setPlaying(-1); return; }
      // 次の文へ。操作の表示は出したままにしてチラつかせない
      reader.rows[idx]?.classList.remove('playing');
      markWord(null);
      setTimeout(() => { if (mine === token) continueAfter(idx); }, CONFIG.speech.gapMs);
    }
  });
}

async function continueAfter(idx) {
  const next = nextPlayable(idx);
  if (next >= 0) { playIndex(next, { scroll: true, flow: true }); return; }
  const sid = nextSectionId();
  if (!sid) { setPlaying(-1); toast('最後まで読み上げました'); return; }
  if (await showSection(sid)) playIndex(0, { scroll: true, flow: true });
}

// 下バー中央の ▶：いま読んでいる行から、続けて読み上げる（鳴っていれば止める）
export function togglePlayFromHere() {
  if (playback.on) stopPlayback();
  else playIndex(reader.anchor.idx, { flow: true, scroll: true });
}

// 再生の操作の ▶／■：止めた文をもう一度
export function togglePlayCursor() {
  if (playback.on) stopPlayback();
  else playIndex(cursor >= 0 ? cursor : reader.anchor.idx);
}

// その文を読む。続けて読むかは「タップした文から続けて読む」の設定どおり
export const playAsSet = (idx) => playIndex(idx, { flow: !!settings.continuous });

// 文を押したとき
export function togglePlayAt(idx) {
  if (playback.idx === idx && speech.speaking) stopPlayback();
  else if (playback.on) playIndex(idx); // 続けて読み上げている最中に別の文を押したら、そこから続ける
  else playAsSet(idx);
}

// 鳴っている文を、新しい速さ・声で読み直す
export function replay() {
  if (playback.on) playIndex(playback.idx);
}

// 前の文・次の文（ページもまたぐ）
export async function playStep(dir) {
  if (!reader.sec) return;
  const from = playback.on ? playback.idx : cursor >= 0 ? cursor : reader.anchor.idx;
  const j = nextPlayable(from, dir);
  reader.userTouchAt = 0; // 自分で押したので、画面をその文まで送る
  if (j >= 0) { playIndex(j, { scroll: true }); return; }
  const sid = dir > 0 ? nextSectionId() : prevSectionId();
  if (sid && await showSection(sid, dir > 0 ? {} : { edge: 'last' })) playIndex(dir > 0 ? 0 : lastPlayable());
}

// 連続再生中の自動スクロール。直前に指で触っていたら邪魔しない
function autoScrollTo(idx) {
  if (performance.now() - reader.userTouchAt < 2500) return;
  scrollToIndex(idx, 0.15, true);
}
