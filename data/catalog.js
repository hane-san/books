// 作品カタログ（手で編集するファイル）
// ※現在の6作品は動作確認用の「仮収録」。収録作品は追って決める。
// ------------------------------------------------------------
// 1作品 = 1エントリ。本文は data/works/<id>/001.js … に置く（形式は docs/data-format.md）。
// 章ごとの行数・通し番号の起点・目次の見出しは `node tools/build.mjs` が
// data/index.generated.js に自動生成するので、ここには書かなくてよい。
//
//   id          : 英小文字のID（フォルダ名と一致させる）
//   icon        : 本棚に出す絵文字
//   title/enTitle/author/authorEn : 表示用
//   sections    : 章ファイルのID（並び順＝読む順）
//   parts       : （任意）部の区切り。from の章から次の part の手前までがその部
//   sectionLabels : （任意）章の表示名を手動で指定したいときだけ
//   titles      : （任意）見出し行に付ける題名ファイル（遠野物語の「題目」など）
//   notes       : （任意）メモ（人名辞典など）ファイル。左→右フリックで開く
//   headingUnit / headingEn : （任意）見出し行の単位（例：'話' / 'Story'）。既定は「一」/「Chapter 1」
window.BOOKS_CATALOG = (function () {
// '001'〜'NNN' を作る小さな補助
const range = (n) => Array.from({ length: n }, (_, i) => String(i + 1).padStart(3, '0'));

return [
  {
    id: 'melos', icon: '🏃', title: '走れメロス', enTitle: 'Run, Melos!',
    author: '太宰治', authorEn: 'Osamu Dazai',
    sections: range(15),
    notes: 'data/works/melos/notes.js'
  },
  {
    id: 'rashomon', icon: '⛩️', title: '羅生門', enTitle: 'Rashomon',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa',
    sections: range(5)
  },
  {
    id: 'kokoro', icon: '🫀', title: 'こころ', enTitle: 'Kokoro',
    author: '夏目漱石', authorEn: 'Natsume Soseki',
    sections: range(55),
    parts: [
      { from: '001', ja: '上　先生と私', en: 'Sensei and I' },
      { from: '019', ja: '中　両親と私', en: 'My Parents and I' },
      { from: '028', ja: '下　先生と遺書', en: "Sensei's Testament" }
    ]
  },
  {
    id: 'tono', icon: '⛰️', title: '遠野物語', enTitle: 'Tales of Tono',
    author: '柳田國男', authorEn: 'Kunio Yanagita',
    sections: range(15),
    titles: 'data/works/tono/titles.js',
    sectionLabels: { '001': '序文' },
    headingUnit: '話', headingEn: 'Story'
  },
  {
    id: 'overcoat', icon: '🧥', title: '外套', enTitle: 'The Overcoat',
    author: 'ゴーゴリ（平井肇 訳）', authorEn: 'Nikolai Gogol',
    sections: range(15)
  },
  {
    id: 'romeo', icon: '🌹', title: 'ロミオとヂュリエット', enTitle: 'Romeo and Juliet',
    author: 'シェークスピア（坪内逍遥 訳）', authorEn: 'William Shakespeare',
    sections: range(15)
  }
];
})();
