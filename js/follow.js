// スクロール追従再生
// ------------------------------------------------------------
// タップしなくても、スクロールして止めると「読んでいる線」にある行の英語を読み上げる。
// 判定のつまみは config.js の CONFIG.follow（待ち時間・最小移動量・割り込み可否）。
import { CONFIG } from './config.js';
import { speech } from './speech.js';
import { reader, playIndex, playableAtOrAfter } from './reader.js';

let enabled = false;
let timer = 0;
let lastIdx = -1;      // 最後に追従で読んだ行
let lastY = -1e9;      // そのときのスクロール位置
let pendingIdx = -1;   // 割り込みOFFのとき、今の文が終わったら読む行

export const follow = {
  get enabled() { return enabled; },
  set(on) {
    enabled = !!on;
    clearTimeout(timer);
    pendingIdx = -1;
    lastIdx = -1;
    lastY = scrollY; // ONにした瞬間の位置ではまだ鳴らさない（少し動かしたら鳴る）
    if (enabled) speech.unlock();
  },
  // 章を開き直したときなど
  reset() { lastIdx = -1; lastY = scrollY; pendingIdx = -1; }
};

function check() {
  if (!enabled || !reader.sec) return;
  if (performance.now() < reader.autoScrollUntil) return;           // 連続再生の自動スクロール
  if (document.querySelector('.sheet.show')) return;                  // シート表示中は鳴らさない
  const idx = playableAtOrAfter(reader.anchor.idx);
  if (idx < 0) return;
  const moved = Math.abs(scrollY - lastY);
  if (idx === lastIdx && moved < CONFIG.follow.minMovePx * 4) return;
  if (moved < CONFIG.follow.minMovePx) return;
  if (reader.playingIdx === idx && speech.speaking) return;           // もう読んでいる
  lastIdx = idx;
  lastY = scrollY;
  if (speech.speaking && !CONFIG.follow.interrupt) { pendingIdx = idx; return; }
  playIndex(idx, { flow: !!reader.settings.continuous });
}

reader.hooks.onScrollSettled.push(() => {
  if (!enabled) return;
  clearTimeout(timer);
  timer = setTimeout(check, CONFIG.follow.settleMs);
});
reader.hooks.onSection.push(() => follow.reset());

// 割り込みOFFのとき：今の文が終わったら、止めた位置の行を読む
speech.onChange((ev) => {
  if (ev.type !== 'end' || ev.cancelled || pendingIdx < 0 || !enabled) return;
  const idx = pendingIdx;
  pendingIdx = -1;
  setTimeout(() => { if (!speech.speaking) playIndex(idx, { flow: !!reader.settings.continuous }); }, CONFIG.speech.gapMs);
});
