// 端末・ブラウザの違いを吸収する（iPhone が主役、Android・PC でも同じように使えるように）
// ------------------------------------------------------------
// ・<html data-os="ios|android|mac|windows|other" data-input="touch|mouse"> を付ける → CSS で出し分け
// ・ホーム画面に追加（インストール）の案内：Android / PC の Chrome・Edge はボタン1つで、iPhone は手順を表示
const ua = navigator.userAgent;
const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; // iPad は Mac を名乗る

export const platform = {
  ios: /iPhone|iPad|iPod/.test(ua) || isIPadOS,
  android: /Android/.test(ua),
  mac: /Macintosh/.test(ua) && !isIPadOS,
  windows: /Windows/.test(ua),
  browser:
    /EdgA?\//.test(ua) ? 'edge' :
    /SamsungBrowser/.test(ua) ? 'samsung' :
    /Firefox|FxiOS/.test(ua) ? 'firefox' :
    /CriOS|Chrome/.test(ua) ? 'chrome' :
    /Safari/.test(ua) ? 'safari' : 'other',
  // マウス・トラックパッドが主な入力か（タッチ主体の端末は false）
  get mouse() { return matchMedia('(hover: hover) and (pointer: fine)').matches; },
  get os() { return this.ios ? 'ios' : this.android ? 'android' : this.mac ? 'mac' : this.windows ? 'windows' : 'other'; }
};

// スマホは縦向きで固定（Android のインストール版は manifest でも固定。ブラウザ・iPhone では効かないので CSS で案内）
export function lockPortrait() {
  const phone = Math.min(screen.width, screen.height) < 600 && matchMedia('(pointer: coarse)').matches;
  if (!phone || !install.standalone) return;
  try { screen.orientation?.lock?.('portrait').catch(() => {}); } catch (_) {}
}

export function applyPlatformAttrs() {
  const root = document.documentElement;
  root.dataset.os = platform.os;
  const setInput = () => { root.dataset.input = platform.mouse ? 'mouse' : 'touch'; };
  setInput();
  matchMedia('(hover: hover) and (pointer: fine)').addEventListener?.('change', setInput); // タブレット＋キーボードの付け外し
}

// ---- インストール（ホーム画面に追加） ----------------------------------------
let deferredPrompt = null;
const installListeners = new Set();
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();            // ブラウザ任せの小さな案内は出さず、本棚のボタンから出す
  deferredPrompt = e;
  installListeners.forEach(fn => fn());
});
addEventListener('appinstalled', () => { deferredPrompt = null; installListeners.forEach(fn => fn()); });

export const install = {
  get standalone() {
    return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true;
  },
  get canPrompt() { return !!deferredPrompt; },
  onChange(fn) { installListeners.add(fn); return () => installListeners.delete(fn); },
  async prompt() {
    if (!deferredPrompt) return false;
    const e = deferredPrompt; deferredPrompt = null;
    e.prompt();
    const choice = await e.userChoice.catch(() => null);
    installListeners.forEach(fn => fn());
    return choice?.outcome === 'accepted';
  },
  // ボタンが出せない端末向けの手順（出せる端末・インストール済みなら空）
  hint() {
    if (this.standalone || this.canPrompt) return '';
    if (platform.ios) return platform.browser === 'safari'
      ? 'Safari の共有ボタン（□↑）→「ホーム画面に追加」で、全画面・オフラインで快適に読めます。'
      : 'iPhone では Safari で開き、共有ボタン（□↑）→「ホーム画面に追加」がおすすめです。';
    if (platform.android) return platform.browser === 'firefox'
      ? 'メニュー（⋮）→「インストール」でホーム画面に追加できます。'
      : 'メニュー（⋮）→「ホーム画面に追加」または「アプリをインストール」で、全画面・オフラインで読めます。';
    if (platform.mac && platform.browser === 'safari') return 'メニューの「ファイル」→「Dockに追加」で、アプリとして開けます。';
    return 'Chrome / Edge のアドレスバー右端のインストールボタンで、アプリとして開けます。';
  }
};
