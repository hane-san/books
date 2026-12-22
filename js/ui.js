// 小物：トースト・テーマ・画面スリープ防止・触覚フィードバック
const $ = (s) => document.querySelector(s);

let toastTimer = 0;
export function toast(message, { action, onAction, ms = 2200 } = {}) {
  const el = $('#toast');
  el.textContent = '';
  const span = document.createElement('span');
  span.textContent = message;
  el.appendChild(span);
  if (action && onAction) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action;
    b.addEventListener('click', () => { el.classList.remove('show'); onAction(); });
    el.appendChild(b);
    ms = Math.max(ms, 4500);
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

const darkQuery = matchMedia('(prefers-color-scheme: dark)');
let themeSetting = 'auto';
export function applyTheme(theme) {
  themeSetting = theme;
  const t = theme === 'auto' ? (darkQuery.matches ? 'night' : 'paper') : theme;
  document.documentElement.dataset.theme = t;
  syncThemeColor();
}
// 端末の時計まわり（ステータスバー）の色：本棚では空の色、読書中は上バーの色
let inReader = false;
export function syncThemeColor(reading = inReader) {
  inReader = reading;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue(reading ? '--bar-solid' : '--sky-1').trim() || '#2470b0';
}
darkQuery.addEventListener?.('change', () => { if (themeSetting === 'auto') applyTheme('auto'); });

export function applyScale(scale) {
  document.documentElement.style.setProperty('--scale', String(scale));
}
export function applyType({ scale, lead, font }) {
  applyScale(scale);
  document.documentElement.style.setProperty('--lead', String(lead || 1));
  if (font) document.documentElement.dataset.font = font; else delete document.documentElement.dataset.font;
}

export function haptic(ms = 12) {
  try { navigator.vibrate?.(ms); } catch (_) {}
}

// 画面を消さない（Screen Wake Lock）。タブが裏に回ると解除されるので戻ったら取り直す
let wakeWanted = false;
let sentinel = null;
async function acquire() {
  if (!wakeWanted || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try {
    sentinel = await navigator.wakeLock.request('screen');
    sentinel.addEventListener?.('release', () => { sentinel = null; });
  } catch (_) { sentinel = null; }
}
export const wakeLock = {
  supported: 'wakeLock' in navigator,
  async set(on) {
    wakeWanted = !!on;
    if (wakeWanted) await acquire();
    else { try { await sentinel?.release(); } catch (_) {} sentinel = null; }
  }
};
document.addEventListener('visibilitychange', () => { if (wakeWanted && !sentinel) acquire(); });

export function relativeTime(t) {
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'たった今';
  if (m < 60) return `${m}分前`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}時間前`;
  const d = Math.round(h / 24);
  return d < 31 ? `${d}日前` : new Date(t).toLocaleDateString('ja-JP');
}

export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch (_) {}
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  Object.assign(ta.style, { position: 'fixed', opacity: '0', left: '-9999px' });
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (_) {}
  ta.remove();
  return ok;
}
