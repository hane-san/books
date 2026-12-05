// ============================================================
// 挙動の調整つまみ（あとから微調整する前提の値はすべてここ）
// ============================================================
export const CONFIG = {
  appName: 'Aozora Reader',

  // 画面の上から何割の高さを「いま読んでいる行」とみなすか。
  // 続きから読む位置の保存・追従再生・通し番号の表示はすべてこの線が基準。
  readingLine: 0.36,

  speech: {
    lang: 'en-GB',                      // 常にイギリス英語
    rates: [0.8, 0.9, 1, 1.1],          // 設定画面に出す再生速度
    defaultRate: 0.9,
    gapMs: 260,                         // 連続再生で次の文に移るまでの間
    maxChunk: 220,                      // これより長い文は文単位に分けて読む（Chrome の途中停止対策）
    // 既定の声の優先順（端末にあるものから選ぶ。設定画面で手動選択も可）
    preferredVoices: [
      'Daniel (Enhanced)', 'Daniel (Premium)', 'Serena (Premium)', 'Serena (Enhanced)', 'Kate (Enhanced)',
      'Arthur', 'Martha', 'Daniel', 'Serena', 'Kate',
      'Google UK English Female', 'Google UK English Male',
      'Microsoft Sonia Online (Natural) - English (United Kingdom)',
      'Microsoft Ryan Online (Natural) - English (United Kingdom)',
      'Microsoft Libby Online (Natural) - English (United Kingdom)'
    ]
  },

  // スクロール追従再生（タップせずにスクロールして止めると、読んでいる行を読み上げる）
  follow: {
    settleMs: 420,        // スクロールが止まってから再生するまでの待ち時間
    minMovePx: 36,        // 前回の再生位置からこれ以上動いたら再生対象にする
    interrupt: true,      // true: 読み上げ中でも新しい位置に切り替える / false: 今の文を読み終えてから
    afterAutoScrollMs: 900 // 連続再生の自動スクロール直後は反応しない時間
  },

  gesture: {
    tapMaxMove: 10,       // これ以上指が動いたらタップではない（px）
    tapMaxMs: 500,
    longPressMs: 520,     // 長押しメニュー（しおり・コピー）
    scrollGuardMs: 140,   // 慣性スクロール中のタッチは「止めただけ」とみなし再生しない
    swipeLockPx: 12,      // 横フリック判定を始める移動量
    swipeRatio: 1.3,      // 横の移動が縦の何倍なら横フリックとみなすか
    swipeOpenRatio: 0.3,  // メモ欄の幅の何割まで引き出したら開くか
    swipeVelocity: 0.45   // これより速いフリック（px/ms）なら距離が短くても開閉
  },

  bars: {
    autoHide: true,       // 読み進めると上下バーを隠して本文を広く
    hideAfterPx: 28,      // 下へこれだけスクロールしたら上下バーを隠す
    showAfterPx: 18       // 上へこれだけ戻したら出す
  },

  savePositionMs: 300,    // 読書位置を保存する間隔
  autoOfflineDefault: true // 開いた作品を自動で端末に保存（機内・圏外でも読めるように）
};
