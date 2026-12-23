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
    rates: [0.7, 0.8, 0.9, 1, 1.1, 1.2], // 再生速度の選択肢（設定画面・再生の操作の「×」）
    defaultRate: 0.9,
    gapMs: 260,                         // 連続再生で次の文に移るまでの間
    playerLingerMs: 5000,               // 読み終わったあと、再生の操作（前の文・次の文）を残しておく時間
    maxChunk: 220,                      // これより長い文は文単位に分けて読む（Chrome の途中停止対策）
    maxChunkNetwork: 160,               // ネット経由の声は約15秒で止まることがあるので、さらに短く
    networkStartMs: 3500,               // ネットの声がこの時間内に鳴り始めなければ端末の声に切り替える
    endGraceMs: 3000,                   // 読み終わりの知らせが来ない端末向け：想定の長さ＋この時間で次の文へ
    // 声のおすすめ順（前ほど優先。実際は「en-GB か・自然さ・圏外で鳴るか」と合わせて点数で選ぶ。設定画面で手動選択も可）
    //   iPhone・Mac：Daniel / Serena / Kate（Enhanced・Premium は設定 → アクセシビリティ → 読み上げコンテンツ → 声 で追加）
    //   Edge：Microsoft ◯◯ Online (Natural)（ネット経由・とても自然）
    //   Chrome（PC）：Google UK English（ネット経由）
    //   Windows：Microsoft Hazel / George / Susan（端末内）
    //   Android：English United Kingdom（Google の音声エンジン。オフライン用データは端末の設定から）
    preferredVoices: [
      'Daniel (Enhanced)', 'Daniel (Premium)', 'Serena (Premium)', 'Serena (Enhanced)', 'Kate (Enhanced)',
      'Arthur', 'Martha', 'Daniel', 'Serena', 'Kate',
      'Microsoft Sonia Online (Natural)', 'Microsoft Ryan Online (Natural)', 'Microsoft Libby Online (Natural)',
      'Microsoft Maisie Online (Natural)', 'Microsoft Thomas Online (Natural)',
      'Google UK English Female', 'Google UK English Male',
      'English United Kingdom', 'English (United Kingdom)',
      'Microsoft Hazel', 'Microsoft George', 'Microsoft Susan'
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
    swipeVelocity: 0.45,  // これより速いフリック（px/ms）なら距離が短くても開閉
    wheelSwipePx: 70,     // トラックパッドの横スワイプでメモを開閉する移動量（PC）
    doubleClickMs: 350    // マウスのダブルクリック（単語選択）を再生の止めと取り違えない間隔
  },

  memo: {
    dockMinWidth: 1100,   // 画面の幅がこれ以上（PC）なら、メモは本文に重ねず右側に並べる（余白が足りなければ本文を左へ寄せる）
    sideWidth: 360
  },

  bars: {
    autoHide: true,       // 読み進めると上下バーを隠して本文を広く
    hideAfterPx: 28,      // 下へこれだけスクロールしたら上下バーを隠す
    showAfterPx: 18       // 上へこれだけ戻したら出す
  },

  startedAfter: 5,        // この番号の文まで進んだら「読みかけ」とみなす（ちょっと開いただけの本は数えない）
  savePositionMs: 300,    // 読書位置を保存する間隔
  autoOfflineDefault: true // 開いた作品を自動で端末に保存（機内・圏外でも読めるように）
};
