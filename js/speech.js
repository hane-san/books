// イギリス英語の読み上げ（Web Speech API）
// ------------------------------------------------------------
// ・声は en-GB を優先して自動選択（設定画面で変更可）
// ・長い文は文単位に分けて順に読む（一部ブラウザの途中停止対策）
// ・iOS は最初の1回をタップ操作の中で鳴らす必要があるので unlock() を用意
import { CONFIG } from './config.js';

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;

let voices = [];
let chosenURI = '';
let rate = CONFIG.speech.defaultRate;
let generation = 0;      // speak/stop のたびに増やし、古い onend を無視する
let speaking = false;
const listeners = new Set();

function refreshVoices() {
  if (!synth) return;
  voices = synth.getVoices() || [];
  listeners.forEach(fn => fn({ type: 'voices' }));
}
if (synth) {
  refreshVoices();
  synth.addEventListener?.('voiceschanged', refreshVoices);
}

const isGB = (v) => /^en[-_]GB/i.test(v.lang || '');

export const speech = {
  supported: !!synth,

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  britishVoices() {
    const gb = voices.filter(isGB);
    return gb.length ? gb : voices.filter(v => /^en/i.test(v.lang || ''));
  },

  setVoice(uri) { chosenURI = uri || ''; },
  setRate(r) { rate = Number(r) || 1; },

  currentVoice() {
    const list = this.britishVoices();
    if (chosenURI) {
      const v = list.find(x => x.voiceURI === chosenURI);
      if (v) return v;
    }
    for (const name of CONFIG.speech.preferredVoices) {
      const v = list.find(x => x.name === name) || list.find(x => x.name.startsWith(name));
      if (v && isGB(v)) return v;
    }
    return list.find(isGB) || list[0] || null;
  },

  get speaking() { return speaking; },

  // iOS Safari 対策：ユーザー操作中に無音の発話を1回入れておく
  unlock() {
    if (!synth || this._unlocked) return;
    this._unlocked = true;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
    } catch (_) {}
  },

  stop() {
    generation++;
    const was = speaking;
    speaking = false;
    try { synth?.cancel(); } catch (_) {}
    if (was) listeners.forEach(fn => fn({ type: 'end', cancelled: true }));
  },

  // text を読み上げる。終わったら onend(true) / 止められたら onend(false)
  speak(text, { onstart, onend, rate: rateOverride } = {}) {
    text = String(text ?? '').replace(/\*\*/g, '').trim();
    if (!synth || !text) { onend?.(false); return; }
    const wasBusy = synth.speaking || synth.pending;
    this.stop();
    const my = ++generation;
    const parts = splitForSpeech(text, CONFIG.speech.maxChunk);
    const voice = this.currentVoice();
    let idx = 0;

    const next = () => {
      if (my !== generation) return;
      if (idx >= parts.length) {
        speaking = false;
        listeners.forEach(fn => fn({ type: 'end', cancelled: false }));
        onend?.(true);
        return;
      }
      const u = new SpeechSynthesisUtterance(parts[idx++]);
      u.lang = CONFIG.speech.lang;
      u.rate = rateOverride || rate;
      if (voice) u.voice = voice;
      u.onend = () => next();
      u.onerror = (e) => {
        if (my !== generation) return;
        if (e.error === 'interrupted' || e.error === 'canceled') return;
        next();
      };
      synth.speak(u);
    };

    speaking = true;
    listeners.forEach(fn => fn({ type: 'start' }));
    onstart?.();
    // cancel 直後の speak を取りこぼすブラウザがあるので、少し待ってから
    if (wasBusy) setTimeout(next, 60); else next();
  }
};

// 長い文を「. ! ? ; :」の後ろで区切って maxLen 以下のかたまりにする
function splitForSpeech(text, maxLen) {
  if (text.length <= maxLen) return [text];
  const pieces = text.match(/[^.!?;:]+[.!?;:]+["”’)]*\s*|[^.!?;:]+$/g) || [text];
  const out = [];
  let buf = '';
  for (const p of pieces) {
    if ((buf + p).length > maxLen && buf) { out.push(buf.trim()); buf = ''; }
    buf += p;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}
