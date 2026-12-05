// 作品カタログ（手で編集するファイル）
// ------------------------------------------------------------
// 棚（BOOKS_SHELVES）＝本棚の見出し。作品の shelf で振り分ける（並び順は棚の定義順→カタログ順）。
//   byAuthor: true なら棚の中を作者ごとの小見出しにする。collapsed: true なら最初は畳んでおく。
window.BOOKS_SHELVES = [
  { id: 'ru', ja: 'ロシア短編', en: 'Russian Short Stories', byAuthor: true,
    note: '一話10〜20分ほどが中心。移動のあいまに一作ずつ。' },
  { id: 'eu', ja: 'ヨーロッパ短編', en: 'European Short Stories', byAuthor: true,
    note: 'カフカの掌編から、モーパッサン・アンデルセンの名作まで。' },
  { id: 'jp', ja: '日本の短編', en: 'Japanese Short Stories', byAuthor: true,
    note: '鴎外・芥川から賢治・南吉まで。教科書でおなじみの名作を英語と並べて。' },
  { id: 'trial', ja: '仮収録', en: 'Trial titles', collapsed: true,
    note: '参考アプリから移した動作確認用の作品です。' }
];

// 1作品 = 1エントリ。本文は data/works/<id>/001.js … に置く（形式は docs/data-format.md）。
// 章ごとの行数・通し番号の起点・目次の見出しは `node tools/build.mjs` が
// data/index.generated.js に自動生成するので、ここには書かなくてよい。
//
//   id          : 英小文字のID（フォルダ名と一致させる）。作者名を頭に付ける（chekhov-sleepy）
//   shelf       : 棚の id（上の BOOKS_SHELVES）
//   icon        : 本棚に出す絵文字
//   title/enTitle/author/authorEn : 表示用
//   translator  : （任意）日本語訳者。本棚に「神西清 訳」と出る
//   orig / year : （任意）原題・発表年（目次の最後の出典欄に出る）
//   aozora      : （任意）青空文庫の図書カードの URL（出典欄にリンク）
//   sections    : 章ファイルのID（並び順＝読む順）
//   parts       : （任意）部の区切り。from の章から次の part の手前までがその部
//   sectionLabels : （任意）章の表示名を手動で指定したいときだけ
//   titles      : （任意）見出し行に付ける題名ファイル（遠野物語の「題目」など）
//   notes       : （任意）メモ（人名辞典など）ファイル。右→左フリックで開く
//   headingUnit / headingEn : （任意）見出し行の単位（例：'話' / 'Story'）。既定は「一」/「Chapter 1」
window.BOOKS_CATALOG = (function () {
// '001'〜'NNN' を作る小さな補助
const range = (n) => Array.from({ length: n }, (_, i) => String(i + 1).padStart(3, '0'));

return [
  // ============ ロシア短編 ============
  // ---- チェーホフ ----
  {
    id: 'chekhov-sleepy', shelf: 'ru', icon: '🌙', title: 'ねむい', enTitle: 'Sleepy',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Спать хочется', year: 1888,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51365.html',
    sections: range(4),
    notes: 'data/works/chekhov-sleepy/notes.js'
  },
  {
    id: 'chekhov-oysters', shelf: 'ru', icon: '🦪', title: 'かき', enTitle: 'Oysters',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Устрицы', year: 1884,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51292.html',
    sections: range(3),
    notes: 'data/works/chekhov-oysters/notes.js'
  },
  {
    id: 'chekhov-lottery', shelf: 'ru', icon: '🎟️', title: '富籤', enTitle: 'The Lottery Ticket',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Выигрышный билет', year: 1887,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51354.html',
    sections: range(3),
    notes: 'data/works/chekhov-lottery/notes.js'
  },
  {
    id: 'chekhov-trifle', shelf: 'ru', icon: '🍐', title: '小波瀾', enTitle: 'A Trifle from Life',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Житейская мелочь', year: 1886,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51353.html',
    sections: range(3),
    notes: 'data/works/chekhov-trifle/notes.js'
  },
  {
    id: 'chekhov-talent', shelf: 'ru', icon: '🎨', title: '天才', enTitle: 'Talent',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Талант', year: 1886,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card52293.html',
    sections: range(2),
    notes: 'data/works/chekhov-talent/notes.js'
  },
  {
    id: 'chekhov-trousseau', shelf: 'ru', icon: '🧵', title: '嫁入り支度', enTitle: 'The Trousseau',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Приданое', year: 1883,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51293.html',
    sections: range(3),
    notes: 'data/works/chekhov-trousseau/notes.js'
  },
  {
    id: 'chekhov-boys', shelf: 'ru', icon: '🧭', title: '少年たち', enTitle: 'Boys',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Мальчики', year: 1887,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51352.html',
    sections: range(3),
    notes: 'data/works/chekhov-boys/notes.js'
  },
  {
    id: 'chekhov-marie', shelf: 'ru', icon: '🎭', title: 'マリ・デル', enTitle: "Mari d'Elle",
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: "Mari d'Elle", year: 1886,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card52294.html',
    sections: range(2),
    notes: 'data/works/chekhov-marie/notes.js'
  },
  {
    id: 'chekhov-exile', shelf: 'ru', icon: '⛴️', title: '追放されて', enTitle: 'In Exile',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'В ссылке', year: 1892,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51735.html',
    sections: range(4),
    notes: 'data/works/chekhov-exile/notes.js'
  },
  {
    id: 'chekhov-darling', shelf: 'ru', icon: '🐈', title: '可愛い女', enTitle: 'The Darling',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Душечка', year: 1899,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card43645.html',
    sections: range(6),
    notes: 'data/works/chekhov-darling/notes.js'
  },
  // ---- ゴーゴリ ----
  {
    id: 'overcoat', shelf: 'ru', icon: '🧥', title: '外套', enTitle: 'The Overcoat',
    author: 'ゴーゴリ', authorEn: 'Nikolai Gogol', translator: '平井肇',
    orig: 'Шинель', year: 1842,
    aozora: 'https://www.aozora.gr.jp/cards/000207/card357.html',
    sections: range(10),
    notes: 'data/works/overcoat/notes.js'
  },

  // ---- ツルゲーネフ ----
  {
    id: 'turgenev-rendezvous', shelf: 'ru', icon: '🍂', title: 'あいびき', enTitle: 'The Tryst',
    author: 'ツルゲーネフ', authorEn: 'Ivan Turgenev', translator: '二葉亭四迷',
    orig: 'Свидание', year: 1850,
    aozora: 'https://www.aozora.gr.jp/cards/000005/card5.html',
    sections: range(4),
    notes: 'data/works/turgenev-rendezvous/notes.js'
  },

  // ---- ドストエフスキー ----
  {
    id: 'dostoevsky-marey', shelf: 'ru', icon: '🐴', title: '百姓マレイ', enTitle: 'The Peasant Marey',
    author: 'ドストエフスキー', authorEn: 'Fyodor Dostoevsky', translator: '神西清',
    orig: 'Мужик Марей', year: 1876,
    aozora: 'https://www.aozora.gr.jp/cards/000363/card47043.html',
    sections: range(2),
    notes: 'data/works/dostoevsky-marey/notes.js'
  },
  {
    id: 'dostoevsky-yolka', shelf: 'ru', icon: '🎄', title: 'キリストのヨルカに召された少年', enTitle: "The Boy at Christ's Christmas Tree",
    author: 'ドストエフスキー', authorEn: 'Fyodor Dostoevsky', translator: '神西清',
    orig: 'Мальчик у Христа на ёлке', year: 1876,
    aozora: 'https://www.aozora.gr.jp/cards/000363/card47042.html',
    sections: range(3),
    notes: 'data/works/dostoevsky-yolka/notes.js'
  },
  // ---- ガルシン ----
  {
    id: 'garshin-neverwas', shelf: 'ru', icon: '🐌', title: '夢がたり', enTitle: 'That Which Never Was',
    author: 'ガルシン', authorEn: 'Vsevolod Garshin', translator: '神西清',
    orig: 'То, чего не было', year: 1882,
    aozora: 'https://www.aozora.gr.jp/cards/000340/card48129.html',
    sections: range(2),
    notes: 'data/works/garshin-neverwas/notes.js'
  },
  {
    id: 'garshin-attalea', shelf: 'ru', icon: '🌴', title: 'アッタレーア・プリンケプス', enTitle: 'Attalea Princeps',
    author: 'ガルシン', authorEn: 'Vsevolod Garshin', translator: '神西清',
    orig: 'Attalea princeps', year: 1880,
    aozora: 'https://www.aozora.gr.jp/cards/000340/card48128.html',
    sections: range(3),
    notes: 'data/works/garshin-attalea/notes.js'
  },

  // ---- ソログープ ----
  {
    id: 'sologub-search', shelf: 'ru', icon: '🔍', title: '身体検査', enTitle: 'The Search',
    author: 'ソログープ', authorEn: 'Fyodor Sologub', translator: '米川正夫',
    aozora: 'https://www.aozora.gr.jp/cards/001199/card56654.html',
    sections: range(4),
    notes: 'data/works/sologub-search/notes.js'
  },
  // ---- アンドレーエフ ----
  {
    id: 'andreyev-dog', shelf: 'ru', icon: '🐕', title: '犬', enTitle: 'Biter',
    author: 'アンドレーエフ', authorEn: 'Leonid Andreyev', translator: '森鴎外',
    orig: 'Кусака', year: 1901,
    aozora: 'https://www.aozora.gr.jp/cards/000907/card4251.html',
    sections: range(4),
    notes: 'data/works/andreyev-dog/notes.js'
  },

  // ============ ヨーロッパ短編 ============
  // ---- カフカ（原田義人 訳） ----
  {
    id: 'kafka-judgement', shelf: 'eu', icon: '⚖️', title: '判決', enTitle: 'The Judgement',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Das Urteil', year: 1913,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49865.html',
    sections: range(5),
    notes: 'data/works/kafka-judgement/notes.js'
  },
  {
    id: 'kafka-messenger', shelf: 'eu', icon: '📜', title: '皇帝の使者', enTitle: 'An Imperial Message',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Eine kaiserliche Botschaft', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49860.html',
    sections: range(1),
    notes: 'data/works/kafka-messenger/notes.js'
  },
  {
    id: 'kafka-cares', shelf: 'eu', icon: '🧵', title: '家長の心配', enTitle: 'The Cares of a Family Man',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Die Sorge des Hausvaters', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49858.html',
    sections: range(1),
    notes: 'data/works/kafka-cares/notes.js'
  },
  {
    id: 'kafka-first-sorrow', shelf: 'eu', icon: '🎪', title: '最初の苦悩', enTitle: 'First Sorrow',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Erstes Leid', year: 1922,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49861.html',
    sections: range(1),
    notes: 'data/works/kafka-first-sorrow/notes.js'
  },
  {
    id: 'kafka-hunger-artist', shelf: 'eu', icon: '🥀', title: '断食芸人', enTitle: 'A Hunger Artist',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Ein Hungerkünstler', year: 1922,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49864.html',
    sections: range(5),
    notes: 'data/works/kafka-hunger-artist/notes.js'
  },
  // ---- モーパッサン ----
  {
    id: 'maupassant-string', shelf: 'eu', icon: '🧶', title: '糸くず', enTitle: 'The Piece of String',
    author: 'モーパッサン', authorEn: 'Guy de Maupassant', translator: '国木田独歩',
    orig: 'La Ficelle', year: 1883,
    aozora: 'https://www.aozora.gr.jp/cards/000903/card42197.html',
    sections: range(4),
    notes: 'data/works/maupassant-string/notes.js'
  },
  {
    id: 'maupassant-necklace', shelf: 'eu', icon: '💎', title: '頸飾り', enTitle: 'The Necklace',
    author: 'モーパッサン', authorEn: 'Guy de Maupassant', translator: '辻潤',
    orig: 'La Parure', year: 1884,
    aozora: 'https://www.aozora.gr.jp/cards/000903/card43555.html',
    sections: range(6),
    notes: 'data/works/maupassant-necklace/notes.js'
  },
  // ---- アンデルセン ----
  {
    id: 'andersen-matchgirl', shelf: 'eu', icon: '🕯️', title: 'マッチ売りの少女', enTitle: 'The Little Match Girl',
    author: 'アンデルセン', authorEn: 'Hans Christian Andersen', translator: '矢崎源九郎',
    orig: 'Den lille Pige med Svovlstikkerne', year: 1845,
    aozora: 'https://www.aozora.gr.jp/cards/000019/card60191.html',
    sections: range(3),
    notes: 'data/works/andersen-matchgirl/notes.js'
  },

  // ============ 日本の短編 ============
  // ---- 森鴎外 ----
  {
    id: 'mori-takasebune', shelf: 'jp', icon: '🛶', title: '高瀬舟', enTitle: 'The Boat on the Takase',
    author: '森鴎外', authorEn: 'Ogai Mori', year: 1916,
    aozora: 'https://www.aozora.gr.jp/cards/000129/card45245.html',
    sections: range(3),
    notes: 'data/works/mori-takasebune/notes.js'
  },
  // ---- 芥川龍之介 ----
  {
    id: 'rashomon', shelf: 'jp', icon: '⛩️', title: '羅生門', enTitle: 'Rashomon',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa', year: 1915,
    aozora: 'https://www.aozora.gr.jp/cards/000879/card127.html',
    sections: range(5),
    notes: 'data/works/rashomon/notes.js'
  },
  {
    id: 'akutagawa-spider', shelf: 'jp', icon: '🕸️', title: '蜘蛛の糸', enTitle: 'The Spider’s Thread',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa', year: 1918,
    aozora: 'https://www.aozora.gr.jp/cards/000879/card92.html',
    sections: range(1),
    notes: 'data/works/akutagawa-spider/notes.js'
  },
  {
    id: 'akutagawa-mikan', shelf: 'jp', icon: '🍊', title: '蜜柑', enTitle: 'Tangerines',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/000879/card43017.html',
    sections: range(2),
    notes: 'data/works/akutagawa-mikan/notes.js'
  },
  {
    id: 'akutagawa-torokko', shelf: 'jp', icon: '🛤️', title: 'トロッコ', enTitle: 'The Truck',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa', year: 1922,
    aozora: 'https://www.aozora.gr.jp/cards/000879/card43016.html',
    sections: range(3),
    notes: 'data/works/akutagawa-torokko/notes.js'
  },
  // ---- 宮沢賢治 ----
  {
    id: 'miyazawa-restaurant', shelf: 'jp', icon: '🍽️', title: '注文の多い料理店', enTitle: 'The Restaurant of Many Orders',
    author: '宮沢賢治', authorEn: 'Kenji Miyazawa', year: 1924,
    aozora: 'https://www.aozora.gr.jp/cards/000081/card43754.html',
    sections: range(4),
    notes: 'data/works/miyazawa-restaurant/notes.js'
  },
  // ---- 梶井基次郎 ----
  {
    id: 'kajii-lemon', shelf: 'jp', icon: '🍋', title: '檸檬', enTitle: 'Lemon',
    author: '梶井基次郎', authorEn: 'Motojiro Kajii', year: 1925,
    aozora: 'https://www.aozora.gr.jp/cards/000074/card424.html',
    sections: range(3),
    notes: 'data/works/kajii-lemon/notes.js'
  },
  // ---- 太宰治 ----
  {
    id: 'dazai-golden', shelf: 'jp', icon: '🌊', title: '黄金風景', enTitle: 'A Golden Landscape',
    author: '太宰治', authorEn: 'Osamu Dazai', year: 1939,
    aozora: 'https://www.aozora.gr.jp/cards/000035/card2257.html',
    sections: range(2),
    notes: 'data/works/dazai-golden/notes.js'
  },
  {
    id: 'melos', shelf: 'jp', icon: '🏃', title: '走れメロス', enTitle: 'Run, Melos!',
    author: '太宰治', authorEn: 'Osamu Dazai', year: 1940,
    aozora: 'https://www.aozora.gr.jp/cards/000035/card1567.html',
    sections: range(12),
    notes: 'data/works/melos/notes.js'
  },
  // ---- 中島敦 ----
  {
    id: 'nakajima-sangetsuki', shelf: 'jp', icon: '🐅', title: '山月記', enTitle: 'The Moon over the Mountain',
    author: '中島敦', authorEn: 'Atsushi Nakajima', year: 1942,
    aozora: 'https://www.aozora.gr.jp/cards/000119/card624.html',
    sections: range(4),
    notes: 'data/works/nakajima-sangetsuki/notes.js'
  },
  // ---- 新美南吉 ----
  {
    id: 'niimi-gon', shelf: 'jp', icon: '🦊', title: 'ごん狐', enTitle: 'Gon the Fox',
    author: '新美南吉', authorEn: 'Nankichi Niimi', year: 1932,
    aozora: 'https://www.aozora.gr.jp/cards/000121/card628.html',
    sections: range(4),
    notes: 'data/works/niimi-gon/notes.js'
  },

  // ============ 仮収録（動作確認用） ============
  {
    id: 'kokoro', shelf: 'trial', icon: '🫀', title: 'こころ', enTitle: 'Kokoro',
    author: '夏目漱石', authorEn: 'Natsume Soseki',
    sections: range(55),
    parts: [
      { from: '001', ja: '上　先生と私', en: 'Sensei and I' },
      { from: '019', ja: '中　両親と私', en: 'My Parents and I' },
      { from: '028', ja: '下　先生と遺書', en: "Sensei's Testament" }
    ]
  },
  {
    id: 'tono', shelf: 'trial', icon: '⛰️', title: '遠野物語', enTitle: 'Tales of Tono',
    author: '柳田國男', authorEn: 'Kunio Yanagita',
    sections: range(15),
    titles: 'data/works/tono/titles.js',
    sectionLabels: { '001': '序文' },
    headingUnit: '話', headingEn: 'Story'
  },
  {
    id: 'romeo', shelf: 'trial', icon: '🌹', title: 'ロミオとヂュリエット', enTitle: 'Romeo and Juliet',
    author: 'シェークスピア', translator: '坪内逍遥', authorEn: 'William Shakespeare',
    sections: range(15)
  }
];
})();
