// イギリス英語の読み上げ（Web Speech API）
// ------------------------------------------------------------
// ・声は端末ごとに名前も質も違う（iPhone：Daniel／Mac：Daniel・Serena／Android：English United Kingdom／
//   Windows：Hazel・George／Edge：Sonia など）。名前の決め打ちではなく、点数をつけて一番よい en-GB を選ぶ
//   （設定画面で手動選択も可）
// ・ネット経由の声（Google UK English・Edge の Natural など）は圏外で鳴らないので、
//   失敗したら端末内の声に切り替えて同じ所から読み直す
// ・長い文は文単位に分けて順に読む（Chrome は1回の発話が長いと途中で止まる）
// ・iOS は最初の1回をタップ操作の中で鳴らす必要があるので unlock() を用意
import { CONFIG } from './config.js';

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;

let voices = [];
let chosenURI = '';
let rate = CONFIG.speech.defaultRate;
let generation = 0;      // speak/stop のたびに増やし、古い onend を無視する
let speaking = false;
let current = null;       // 話している発話への参照（Chrome は参照が切れると onend を落とすことがある）
let unlockInFlight = false;
const failed = new Set(); // この起動中に鳴らなかった声（voiceURI）
const listeners = new Set();
const emit = (ev) => listeners.forEach(fn => fn(ev));

function refreshVoices() {
  if (!synth) return;
  voices = synth.getVoices() || [];
  emit({ type: 'voices' });
}
if (synth) {
  refreshVoices();
  synth.addEventListener?.('voiceschanged', refreshVoices);
  // voiceschanged が来ないブラウザ（一部の Android・Firefox）向けに、最初の数秒だけ様子を見る
  let tries = 0;
  const poll = setInterval(() => {
    if (voices.length || ++tries > 20) { clearInterval(poll); return; }
    refreshVoices();
  }, 250);
}
// アプリに戻ってきたとき、一時停止のまま固まっていたら再開
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { try { if (synth?.paused) synth.resume(); } catch (_) {} }
});
addEventListener('online', () => { failed.clear(); emit({ type: 'voices' }); });
addEventListener('offline', () => emit({ type: 'voices' }));

const langOf = (v) => (v.lang || '').replace('_', '-');
const isGB = (v) => /^en-GB/i.test(langOf(v));
const isLocal = (v) => v.localService !== false;   // 未対応ブラウザは端末内扱い

// 声の点数：イギリス英語であること＞自然さ＞おすすめ順＞圏外でも鳴ること
function score(v) {
  const lang = langOf(v);
  if (!/^en/i.test(lang)) return -1e9;
  const name = v.name || '';
  let s = isGB(v) ? 100 : 0;
  if (/Premium/i.test(name)) s += 35;
  else if (/Enhanced/i.test(name)) s += 28;
  else if (/Natural|Neural/i.test(name)) s += 30;
  const pref = CONFIG.speech.preferredVoices;
  const pi = pref.findIndex(p => name === p || name.startsWith(p));
  if (pi >= 0) s += 50 - 2 * pi;
  if (/compact|eloquence|novelty/i.test(v.voiceURI || '')) s -= 15; // iOS/Mac の簡易版・おもしろ声
  if (!isLocal(v)) s += navigator.onLine === false ? -200 : -2;
  if (failed.has(v.voiceURI)) s -= 300;
  return s;
}
const byScore = (list) => list.map(v => [score(v), v]).sort((a, b) => b[0] - a[0]).map(x => x[1]);

export const speech = {
  supported: !!synth,

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  // 設定画面に出す候補（よい順）。en-GB が1つも無い端末だけ英語全般
  britishVoices() {
    const gb = voices.filter(isGB);
    return byScore(gb.length ? gb : voices.filter(v => /^en/i.test(langOf(v))));
  },
  isLocal,
  // 画面に出す短い名前（「Microsoft Hazel - English (United Kingdom)」→「Hazel」）
  label(v) {
    if (!v) return '';
    return (v.name || '').replace(/\s+[-–]\s+English.*$/i, '').replace(/^Microsoft\s+/i, '').replace(/\s+Online\s+\(Natural\)/i, ' (Natural)').trim() || v.name;
  },

  setVoice(uri) { chosenURI = uri || ''; },
  setRate(r) { rate = Number(r) || 1; },

  autoVoice() { return this.britishVoices()[0] || null; },
  currentVoice() {
    if (chosenURI && !failed.has(chosenURI)) {
      const v = voices.find(x => x.voiceURI === chosenURI);
      if (v) return v;
    }
    return this.autoVoice();
  },
  // ネットの声が鳴らなかったときの代わり：端末内の一番よい声
  localFallback(except) {
    return this.britishVoices().find(v => isLocal(v) && v !== except && !failed.has(v.voiceURI)) || null;
  },

  get speaking() { return speaking; },

  // iOS Safari 対策：ユーザー操作中に無音の発話を1回入れておく
  unlock() {
    if (!synth || this._unlocked) return;
    this._unlocked = true;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      unlockInFlight = true;
      u.onend = u.onerror = () => { unlockInFlight = false; };
      setTimeout(() => { unlockInFlight = false; }, 1000);
      current = u;
      synth.speak(u);
    } catch (_) {}
  },

  stop() {
    generation++;
    const was = speaking;
    speaking = false;
    try { synth?.cancel(); } catch (_) {}
    if (was) emit({ type: 'end', cancelled: true });
  },

  // text を読み上げる。終わったら onend(true) / 止められたら onend(false)
  // onword(start, end)：いま読んでいる単語の位置（知らせてくれる声だけ。ネット経由の声は来ないことが多い）
  speak(text, { onstart, onend, onword, rate: rateOverride } = {}) {
    text = String(text ?? '').replace(/\*\*/g, '').trim();
    if (!synth || !text) { onend?.(false); return; }
    // 無音の解錠発話だけが残っている場合は待たない（iPhone で最初の1回をタップ操作の中で鳴らすため）
    const wasBusy = (synth.speaking || synth.pending) && !unlockInFlight;
    unlockInFlight = false;
    this.stop();
    try { if (synth.paused) synth.resume(); } catch (_) {}   // 画面ロック・アプリ切替のあと一時停止のままになる端末がある
    const my = ++generation;
    let voice = this.currentVoice();
    // ネットの声は Chrome で約15秒を超えると止まるので、短めに区切る
    const maxLen = voice && !isLocal(voice) ? CONFIG.speech.maxChunkNetwork : CONFIG.speech.maxChunk;
    const parts = splitForSpeech(text, maxLen);
    let cur = 0;
    const offsets = parts.map(p => { const at = Math.max(cur, text.indexOf(p, cur)); cur = at + p.length; return at; });
    let idx = 0;

    const finish = () => {
      speaking = false;
      emit({ type: 'end', cancelled: false });
      onend?.(true);
    };

    const say = (part, retried, offset) => {
      if (my !== generation) return;
      const u = new SpeechSynthesisUtterance(part);
      let done = false, started = false, watchdog = 0, endDog = 0;
      current = u;
      u.lang = CONFIG.speech.lang;
      u.rate = rateOverride || rate;
      if (voice) { u.voice = voice; u.lang = langOf(voice) || u.lang; } // Android の「en_GB」は「en-GB」に直して渡す

      // ネットの声が鳴らない → 端末内の声で同じかたまりを読み直す
      const fallBack = (why) => {
        if (done) return;
        done = true; clearTimeout(watchdog); clearTimeout(endDog);
        const bad = voice;
        if (bad) failed.add(bad.voiceURI);
        const alt = this.localFallback(bad);
        if (!retried && alt) {
          voice = alt;
          emit({ type: 'fallback', from: bad, to: alt, why });
          try { synth.cancel(); } catch (_) {}
          setTimeout(() => say(part, true, offset), 60);
        } else {
          emit({ type: 'error', why, voice: bad });   // 代わりの声もない（端末に英語の声がない・音声エンジンが止まっている）
          next();
        }
      };

      u.onboundary = (e) => {
        if (!onword || my !== generation || (e.name && e.name !== 'word')) return;
        const len = e.charLength || (part.slice(e.charIndex).match(/^[\w’'-]+/) || [''])[0].length;
        if (len) onword(offset + e.charIndex, offset + e.charIndex + len);
      };
      u.onstart = () => { started = true; clearTimeout(watchdog); };
      u.onend = () => {
        if (done || my !== generation) return;
        done = true; clearTimeout(watchdog); clearTimeout(endDog);
        next();
      };
      u.onerror = (e) => {
        if (done || my !== generation) return;
        if (e.error === 'interrupted' || e.error === 'canceled') return;
        if (/network|synthesis-failed|synthesis-unavailable|voice-unavailable|language-unavailable/.test(e.error || '')) {
          fallBack(e.error);
          return;
        }
        done = true; clearTimeout(watchdog); clearTimeout(endDog);
        next();
      };
      // 終わりの知らせ（onend）が来ないまま止まる端末がある（一部の Android など）→ 連続再生が途切れないように見張る
      //   ・話し始めたあと、エンジンが「もう話していない」状態が2回続いたら終わったとみなす
      //   ・それでも分からなければ、読み終わるはずの時間（＋余裕）を過ぎたら次へ
      const expectMs = (part.length * 75) / (u.rate || 1) + CONFIG.speech.endGraceMs;
      const t0 = performance.now();
      let quiet = 0;
      const checkEnd = () => {
        if (done || my !== generation) return;
        const busy = synth.speaking || synth.pending;
        quiet = started && !busy && !synth.paused ? quiet + 1 : 0;
        const overdue = performance.now() - t0 > (busy ? expectMs * 3 : expectMs);
        if (quiet >= 2 || overdue) { done = true; clearTimeout(watchdog); next(); return; }
        endDog = setTimeout(checkEnd, 700);
      };
      endDog = setTimeout(checkEnd, 700);
      // 圏外のネット音声はエラーも出さずに黙ることがある → しばらく始まらなければ切り替え
      if (voice && !isLocal(voice)) {
        watchdog = setTimeout(() => { if (!started && my === generation) fallBack('timeout'); }, CONFIG.speech.networkStartMs);
      }
      synth.speak(u);
    };

    const next = () => {
      if (my !== generation) return;
      if (idx >= parts.length) { current = null; finish(); return; }
      const k = idx++;
      say(parts[k], false, offsets[k]);
    };

    speaking = true;
    emit({ type: 'start' });
    onstart?.();
    // cancel 直後の speak を取りこぼすブラウザがあるので、少し待ってから
    if (wasBusy) setTimeout(next, 60); else next();
  }
};

// 長い文を「. ! ? ; :」の後ろで区切って maxLen 以下のかたまりにする（それでも長ければ「,」で）
function splitForSpeech(text, maxLen) {
  if (text.length <= maxLen) return [text];
  const pack = (pieces) => {
    const out = [];
    let buf = '';
    for (const p of pieces) {
      if ((buf + p).length > maxLen && buf) { out.push(buf.trim()); buf = ''; }
      buf += p;
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  };
  const sentences = pack(text.match(/[^.!?;:]+[.!?;:]+["”’)]*\s*|[^.!?;:]+$/g) || [text]);
  return sentences.flatMap(s => s.length <= maxLen ? [s] : pack(s.match(/[^,—]+[,—]+\s*|[^,—]+$/g) || [s]));
}
