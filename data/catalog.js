// 作品カタログ（手で編集するファイル）
// ------------------------------------------------------------
// 棚（BOOKS_SHELVES）＝本棚の見出し。作品の shelf で振り分ける（並び順は棚の定義順→カタログ順）。
//   byAuthor: true なら棚の中を作者ごとの小見出しにする。collapsed: true なら最初は畳んでおく。
window.BOOKS_SHELVES = [
  { id: 'ru', ja: 'ロシア短編', en: 'Russian Short Stories', byAuthor: true,
    note: '一話10〜20分ほどが中心。迷ったら、短くてくすっと笑える「富籤」か、心あたたまる「百姓マレイ」から。' },
  { id: 'eu', ja: 'ヨーロッパ短編', en: 'European Short Stories', byAuthor: true,
    note: 'カフカの掌編から、モーパッサン・アンデルセンの名作まで。迷ったら、数分で読める「皇帝の使者」か、結末が有名な「頸飾り」から。' },
  { id: 'jp', ja: '日本の短編', en: 'Japanese Short Stories', byAuthor: true,
    note: '鴎外・芥川から賢治・南吉まで。迷ったら、7分ほどで読める「蜘蛛の糸」か「蜜柑」から。' },
  { id: 'trial', ja: '仮収録', en: 'Trial titles', collapsed: true,
    note: '参考アプリから移した動作確認用の作品です。三作とも青空文庫の原文どおりの全文に戻しました（ロミオとヂュリエットはト書き・訳注も含みます）。' }
];

// 1作品 = 1エントリ。本文は data/works/<id>/001.js … に置く（形式は docs/data-format.md）。
// 章ごとの行数・通し番号の起点・目次の見出しは `node tools/build.mjs` が
// data/index.generated.js に自動生成するので、ここには書かなくてよい。
//
//   id          : 英小文字のID（フォルダ名と一致させる）。作者名を頭に付ける（chekhov-sleepy）
//   shelf       : 棚の id（上の BOOKS_SHELVES）
//   icon        : 本棚に出す絵文字
//   blurb       : 本棚に出す短い紹介（ネタバレなし、1〜2文）
//   mood        : 読み味の札（くすっと・しみじみ・ほろり・ぞくっと・ずしん・ふしぎ・ほっこり・胸あつ）
//   start       : true なら「はじめの一冊」の札（各棚に1〜2作）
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
    blurb: '子守り奉公の十三歳ワーリカは、眠くて眠くてたまらない。夢とうつつが溶けあっていく、張りつめた一夜。',
    mood: ['ぞくっと'],
    sections: range(4),
    notes: 'data/works/chekhov-sleepy/notes.js'
  },
  {
    id: 'chekhov-oysters', shelf: 'ru', icon: '🦪', title: 'かき', enTitle: 'Oysters',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Устрицы', year: 1884,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51292.html',
    blurb: '雨のモスクワで、おなかをすかせた八つの少年が、看板の「かき」という字から見たこともない生きものを思い描く。',
    mood: ['ほろり', 'くすっと'],
    sections: range(3),
    notes: 'data/works/chekhov-oysters/notes.js'
  },
  {
    id: 'chekhov-lottery', shelf: 'ru', icon: '🎟️', title: '富籤', enTitle: 'The Lottery Ticket',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Выигрышный билет', year: 1887,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51354.html',
    blurb: '妻の富くじが当たっているかも？　番号を確かめる前に、夫婦の空想はどこまでもふくらんで――。',
    mood: ['くすっと'], start: true,
    sections: range(3),
    notes: 'data/works/chekhov-lottery/notes.js'
  },
  {
    id: 'chekhov-trifle', shelf: 'ru', icon: '🍐', title: '小波瀾', enTitle: 'A Trifle from Life',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Житейская мелочь', year: 1886,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51353.html',
    blurb: '人妻のもとへ通う男が、その幼い息子から、思いがけない「ひみつ」を打ち明けられる。',
    mood: ['ずしん'],
    sections: range(3),
    notes: 'data/works/chekhov-trifle/notes.js'
  },
  {
    id: 'chekhov-talent', shelf: 'ru', icon: '🎨', title: '天才', enTitle: 'Talent',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Талант', year: 1886,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card52293.html',
    blurb: '夏の終わりの別荘。大きな構想ばかり語る若い画家と、彼を天才と信じる娘。',
    mood: ['くすっと', 'しみじみ'],
    sections: range(2),
    notes: 'data/works/chekhov-talent/notes.js'
  },
  {
    id: 'chekhov-trousseau', shelf: 'ru', icon: '🧵', title: '嫁入り支度', enTitle: 'The Trousseau',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Приданое', year: 1883,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51293.html',
    blurb: '小さな家で、母と娘は今日も嫁入り支度を縫いつづける。訪ねるたびに、少しずつ何かが変わっていく。',
    mood: ['しみじみ'],
    sections: range(3),
    notes: 'data/works/chekhov-trousseau/notes.js'
  },
  {
    id: 'chekhov-boys', shelf: 'ru', icon: '🧭', title: '少年たち', enTitle: 'Boys',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Мальчики', year: 1887,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51352.html',
    blurb: 'クリスマス休暇に帰ってきた中学生と、無口な友だち。二人はなにやら大それた計画をひそひそ相談中。',
    mood: ['くすっと', 'ほっこり'],
    sections: range(3),
    notes: 'data/works/chekhov-boys/notes.js'
  },
  {
    id: 'chekhov-marie', shelf: 'ru', icon: '🎭', title: 'マリ・デル', enTitle: "Mari d'Elle",
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: "Mari d'Elle", year: 1886,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card52294.html',
    blurb: '人気の歌姫と、その稼ぎで暮らす夫。「マリ・デル（彼女の夫）」と呼ばれる男の言い分とは。',
    mood: ['くすっと'],
    sections: range(2),
    notes: 'data/works/chekhov-marie/notes.js'
  },
  {
    id: 'chekhov-exile', shelf: 'ru', icon: '⛴️', title: '追放されて', enTitle: 'In Exile',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'В ссылке', year: 1892,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card51735.html',
    blurb: 'シベリアの渡し場。「何も欲しがらない」が信条の老渡し守と、故郷の妻を思いつづける若いタタール人。',
    mood: ['ずしん'],
    sections: range(4),
    notes: 'data/works/chekhov-exile/notes.js'
  },
  {
    id: 'chekhov-darling', shelf: 'ru', icon: '🐈', title: '可愛い女', enTitle: 'The Darling',
    author: 'チェーホフ', authorEn: 'Anton Chekhov', translator: '神西清',
    orig: 'Душечка', year: 1899,
    aozora: 'https://www.aozora.gr.jp/cards/001155/card43645.html',
    blurb: 'いつも誰かを愛さずにいられないオーレンカ。愛する人が変わるたび、彼女の口ぐせも変わっていく。',
    mood: ['くすっと', 'しみじみ'],
    sections: range(6),
    notes: 'data/works/chekhov-darling/notes.js'
  },
  // ---- ゴーゴリ ----
  {
    id: 'overcoat', shelf: 'ru', icon: '🧥', title: '外套', enTitle: 'The Overcoat',
    author: 'ゴーゴリ', authorEn: 'Nikolai Gogol', translator: '平井肇',
    orig: 'Шинель', year: 1842,
    aozora: 'https://www.aozora.gr.jp/cards/000207/card357.html',
    blurb: 'ペテルブルグの役所で清書ひとすじの小役人アカーキイ。すり切れた外套の新調が、彼の人生の一大事業になる。',
    mood: ['くすっと', 'ほろり'],
    sections: range(8),
    notes: 'data/works/overcoat/notes.js'
  },

  // ---- ツルゲーネフ ----
  {
    id: 'turgenev-rendezvous', shelf: 'ru', icon: '🍂', title: 'あいびき', enTitle: 'The Tryst',
    author: 'ツルゲーネフ', authorEn: 'Ivan Turgenev', translator: '二葉亭四迷',
    orig: 'Свидание', year: 1850,
    aozora: 'https://www.aozora.gr.jp/cards/000005/card5.html',
    blurb: '秋の白樺林で雨やどりしていた猟人が、百姓娘と若い侍僕の別れを目にする。二葉亭四迷の名訳で知られる一編。',
    mood: ['しみじみ'],
    sections: range(4),
    notes: 'data/works/turgenev-rendezvous/notes.js'
  },

  // ---- ドストエフスキー ----
  {
    id: 'dostoevsky-marey', shelf: 'ru', icon: '🐴', title: '百姓マレイ', enTitle: 'The Peasant Marey',
    author: 'ドストエフスキー', authorEn: 'Fyodor Dostoevsky', translator: '神西清',
    orig: 'Мужик Марей', year: 1876,
    aozora: 'https://www.aozora.gr.jp/cards/000363/card47043.html',
    blurb: '監獄の中で、ふと九つの夏がよみがえる。狼におびえた少年に、百姓マレイがかけたことば。',
    mood: ['ほろり'], start: true,
    sections: range(2),
    notes: 'data/works/dostoevsky-marey/notes.js'
  },
  {
    id: 'dostoevsky-yolka', shelf: 'ru', icon: '🎄', title: 'キリストのヨルカに召された少年', enTitle: "The Boy at Christ's Christmas Tree",
    author: 'ドストエフスキー', authorEn: 'Fyodor Dostoevsky', translator: '神西清',
    orig: 'Мальчик у Христа на ёлке', year: 1876,
    aozora: 'https://www.aozora.gr.jp/cards/000363/card47042.html',
    blurb: 'クリスマス・イヴ、見知らぬ大きな町に迷い出た小さな男の子。ドストエフスキーが語る冬の物語。',
    mood: ['ほろり'],
    sections: range(3),
    notes: 'data/works/dostoevsky-yolka/notes.js'
  },
  // ---- ガルシン ----
  {
    id: 'garshin-neverwas', shelf: 'ru', icon: '🐌', title: '夢がたり', enTitle: 'That Which Never Was',
    author: 'ガルシン', authorEn: 'Vsevolod Garshin', translator: '神西清',
    orig: 'То, чего не было', year: 1882,
    aozora: 'https://www.aozora.gr.jp/cards/000340/card48129.html',
    blurb: '夏の昼さがり、庭のかたつむりやバッタたちが「生きるとは何か」を論じあう。小さな哲学者たちの寓話。',
    mood: ['くすっと', 'ふしぎ'],
    sections: range(2),
    notes: 'data/works/garshin-neverwas/notes.js'
  },
  {
    id: 'garshin-attalea', shelf: 'ru', icon: '🌴', title: 'アッタレーア・プリンケプス', enTitle: 'Attalea Princeps',
    author: 'ガルシン', authorEn: 'Vsevolod Garshin', translator: '神西清',
    orig: 'Attalea princeps', year: 1880,
    aozora: 'https://www.aozora.gr.jp/cards/000340/card48128.html',
    blurb: 'ガラスの温室に閉じこめられた南国の椰子が、ほんとうの空を求めて伸びていく。',
    mood: ['ふしぎ', 'ずしん'],
    sections: range(3),
    notes: 'data/works/garshin-attalea/notes.js'
  },

  // ---- ソログープ ----
  {
    id: 'sologub-search', shelf: 'ru', icon: '🔍', title: '身体検査', enTitle: 'The Search',
    author: 'ソログープ', authorEn: 'Fyodor Sologub', translator: '米川正夫',
    aozora: 'https://www.aozora.gr.jp/cards/001199/card56654.html',
    blurb: '破れたシャツで登校した日に、盗みの疑いをかけられた中学生シューラ。教室で「身体検査」が始まる。',
    mood: ['ずしん'],
    sections: range(4),
    notes: 'data/works/sologub-search/notes.js'
  },
  // ---- アンドレーエフ ----
  {
    id: 'andreyev-dog', shelf: 'ru', icon: '🐕', title: '犬', enTitle: 'Biter',
    author: 'アンドレーエフ', authorEn: 'Leonid Andreyev', translator: '森鴎外',
    orig: 'Кусака', year: 1901,
    aozora: 'https://www.aozora.gr.jp/cards/000907/card4251.html',
    blurb: '人に蹴られて育った野良犬が、別荘に来た一家に、はじめて心をひらいていく。',
    mood: ['ほろり'],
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
    blurb: '婚約したばかりのゲオルクが、異国の友に手紙を書き、老いた父の部屋を訪ねる。カフカが一晩で書きあげた作品。',
    mood: ['ぞくっと'],
    sections: range(5),
    notes: 'data/works/kafka-judgement/notes.js'
  },
  {
    id: 'kafka-messenger', shelf: 'eu', icon: '📜', title: '皇帝の使者', enTitle: 'An Imperial Message',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Eine kaiserliche Botschaft', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49860.html',
    blurb: '死の床の皇帝が、ほかならぬ「君」に伝言を託した。使者は走りだす――。数分で読める、果てしない一編。',
    mood: ['ふしぎ'], start: true,
    sections: range(1),
    notes: 'data/works/kafka-messenger/notes.js'
  },
  {
    id: 'kafka-cares', shelf: 'eu', icon: '🧵', title: '家長の心配', enTitle: 'The Cares of a Family Man',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Die Sorge des Hausvaters', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49858.html',
    blurb: '家の階段や廊下に住みつく、星形の糸巻のような「オドラデク」。それはいったい何なのか。',
    mood: ['ふしぎ', 'くすっと'],
    sections: range(1),
    notes: 'data/works/kafka-cares/notes.js'
  },
  {
    id: 'kafka-first-sorrow', shelf: 'eu', icon: '🎪', title: '最初の苦悩', enTitle: 'First Sorrow',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Erstes Leid', year: 1922,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49861.html',
    blurb: '昼も夜もブランコの上で暮らす空中ブランコ乗り。彼が興行主にぽつりと打ち明けた、ささやかな願い。',
    mood: ['しみじみ'],
    sections: range(1),
    notes: 'data/works/kafka-first-sorrow/notes.js'
  },
  {
    id: 'kafka-hunger-artist', shelf: 'eu', icon: '🥀', title: '断食芸人', enTitle: 'A Hunger Artist',
    author: 'カフカ', authorEn: 'Franz Kafka', translator: '原田義人',
    orig: 'Ein Hungerkünstler', year: 1922,
    aozora: 'https://www.aozora.gr.jp/cards/001235/card49864.html',
    blurb: '檻の中で何十日も断食してみせる芸人。かつて町じゅうを沸かせたその芸は、やがて――。',
    mood: ['ずしん'],
    sections: range(5),
    notes: 'data/works/kafka-hunger-artist/notes.js'
  },
  // ---- モーパッサン ----
  {
    id: 'maupassant-string', shelf: 'eu', icon: '🧶', title: '糸くず', enTitle: 'The Piece of String',
    author: 'モーパッサン', authorEn: 'Guy de Maupassant', translator: '国木田独歩',
    orig: 'La Ficelle', year: 1883,
    aozora: 'https://www.aozora.gr.jp/cards/000903/card42197.html',
    blurb: '市の日、道に落ちていた糸くずを拾ったばかりに、老百姓は思わぬ騒ぎに巻きこまれる。国木田独歩の訳。',
    mood: ['ずしん'],
    sections: range(4),
    notes: 'data/works/maupassant-string/notes.js'
  },
  {
    id: 'maupassant-necklace', shelf: 'eu', icon: '💎', title: '頸飾り', enTitle: 'The Necklace',
    author: 'モーパッサン', authorEn: 'Guy de Maupassant', translator: '辻潤',
    orig: 'La Parure', year: 1884,
    aozora: 'https://www.aozora.gr.jp/cards/000903/card43555.html',
    blurb: '美しいのに華やかな暮らしに手が届かないロイゼル夫人。夜会に出るため、友人から首飾りを借りるが――。',
    mood: ['ぞくっと'], start: true,
    sections: range(6),
    notes: 'data/works/maupassant-necklace/notes.js'
  },
  // ---- アンデルセン ----
  {
    id: 'andersen-matchgirl', shelf: 'eu', icon: '🕯️', title: 'マッチ売りの少女', enTitle: 'The Little Match Girl',
    author: 'アンデルセン', authorEn: 'Hans Christian Andersen', translator: '矢崎源九郎',
    orig: 'Den lille Pige med Svovlstikkerne', year: 1845,
    aozora: 'https://www.aozora.gr.jp/cards/000019/card60191.html',
    blurb: '大みそかの晩、はだしでマッチを売り歩く少女。寒さの中で一本すってみると、あたたかな光が見えてくる。',
    mood: ['ほろり'],
    sections: range(3),
    notes: 'data/works/andersen-matchgirl/notes.js'
  },

  // ============ 日本の短編 ============
  // ---- 森鴎外 ----
  {
    id: 'mori-takasebune', shelf: 'jp', icon: '🛶', title: '高瀬舟', enTitle: 'The Boat on the Takase',
    author: '森鴎外', authorEn: 'Ogai Mori', year: 1916,
    aozora: 'https://www.aozora.gr.jp/cards/000129/card45245.html',
    blurb: '遠島の罪人を運ぶ高瀬舟。弟殺しの罪人・喜助は、なぜか晴れやかな顔をしていた。護送の同心が聞いた身の上話。',
    mood: ['しみじみ', 'ずしん'],
    sections: range(3),
    notes: 'data/works/mori-takasebune/notes.js'
  },
  // ---- 芥川龍之介 ----
  {
    id: 'rashomon', shelf: 'jp', icon: '⛩️', title: '羅生門', enTitle: 'Rashomon',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa', year: 1915,
    aozora: 'https://www.aozora.gr.jp/cards/000879/card127.html',
    blurb: '荒れはてた平安京の羅生門。主人に暇を出された下人は、雨やみを待ちながら、飢え死にか盗人かを考えている。',
    mood: ['ぞくっと'],
    sections: range(5),
    notes: 'data/works/rashomon/notes.js'
  },
  {
    id: 'akutagawa-spider', shelf: 'jp', icon: '🕸️', title: '蜘蛛の糸', enTitle: 'The Spider’s Thread',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa', year: 1918,
    aozora: 'https://www.aozora.gr.jp/cards/000879/card92.html',
    blurb: '地獄の底の大泥棒カンダタのもとへ、極楽から一本の蜘蛛の糸がするすると下りてくる。',
    mood: ['ふしぎ'], start: true,
    sections: range(1),
    notes: 'data/works/akutagawa-spider/notes.js'
  },
  {
    id: 'akutagawa-mikan', shelf: 'jp', icon: '🍊', title: '蜜柑', enTitle: 'Tangerines',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/000879/card43017.html',
    blurb: '冬の夕暮れ、横須賀線の二等車。倦み疲れた「私」の前に、垢じみた田舎の小娘が乗りこんでくる。',
    mood: ['しみじみ'], start: true,
    sections: range(2),
    notes: 'data/works/akutagawa-mikan/notes.js'
  },
  {
    id: 'akutagawa-torokko', shelf: 'jp', icon: '🛤️', title: 'トロッコ', enTitle: 'The Truck',
    author: '芥川龍之介', authorEn: 'Ryunosuke Akutagawa', year: 1922,
    aozora: 'https://www.aozora.gr.jp/cards/000879/card43016.html',
    blurb: 'トロッコに乗ってみたくてたまらない八つの良平。ある日、若い土工たちが押させてくれることになって――。',
    mood: ['しみじみ'],
    sections: range(3),
    notes: 'data/works/akutagawa-torokko/notes.js'
  },
  // ---- 宮沢賢治 ----
  {
    id: 'miyazawa-restaurant', shelf: 'jp', icon: '🍽️', title: '注文の多い料理店', enTitle: 'The Restaurant of Many Orders',
    author: '宮沢賢治', authorEn: 'Kenji Miyazawa', year: 1924,
    aozora: 'https://www.aozora.gr.jp/cards/000081/card43754.html',
    blurb: '山奥で道に迷った二人の紳士の前に、立派な西洋料理店「山猫軒」があらわれる。扉ごとに書かれた「注文」とは。',
    mood: ['ぞくっと', 'くすっと'],
    sections: range(4),
    notes: 'data/works/miyazawa-restaurant/notes.js'
  },
  // ---- 梶井基次郎 ----
  {
    id: 'kajii-lemon', shelf: 'jp', icon: '🍋', title: '檸檬', enTitle: 'Lemon',
    author: '梶井基次郎', authorEn: 'Motojiro Kajii', year: 1925,
    aozora: 'https://www.aozora.gr.jp/cards/000074/card424.html',
    blurb: 'えたいの知れない不吉な塊に圧えつけられ、京都の街をさまよう「私」。ある果物屋で、一顆の檸檬を手にとる。',
    mood: ['ふしぎ'],
    sections: range(3),
    notes: 'data/works/kajii-lemon/notes.js'
  },
  // ---- 太宰治 ----
  {
    id: 'dazai-golden', shelf: 'jp', icon: '🌊', title: '黄金風景', enTitle: 'A Golden Landscape',
    author: '太宰治', authorEn: 'Osamu Dazai', year: 1939,
    aozora: 'https://www.aozora.gr.jp/cards/000035/card2257.html',
    blurb: '子どものころ、のろくさい女中お慶をいじめぬいた「私」。落ちぶれた今になって、思いがけずその名を聞く。',
    mood: ['ほろり'],
    sections: range(2),
    notes: 'data/works/dazai-golden/notes.js'
  },
  {
    id: 'melos', shelf: 'jp', icon: '🏃', title: '走れメロス', enTitle: 'Run, Melos!',
    author: '太宰治', authorEn: 'Osamu Dazai', year: 1940,
    aozora: 'https://www.aozora.gr.jp/cards/000035/card1567.html',
    blurb: '人質になった親友を救うため、メロスは走る。約束の日没までに、王の待つシラクスの市へ。',
    mood: ['胸あつ'],
    sections: range(12),
    notes: 'data/works/melos/notes.js'
  },
  // ---- 中島敦 ----
  {
    id: 'nakajima-sangetsuki', shelf: 'jp', icon: '🐅', title: '山月記', enTitle: 'The Moon over the Mountain',
    author: '中島敦', authorEn: 'Atsushi Nakajima', year: 1942,
    aozora: 'https://www.aozora.gr.jp/cards/000119/card624.html',
    blurb: '詩人として名を残そうとして、ついに姿を消した李徴。翌年、旧友の袁傪は山中で一匹の虎に出会う。',
    mood: ['ずしん'],
    sections: range(4),
    notes: 'data/works/nakajima-sangetsuki/notes.js'
  },
  // ---- 新美南吉 ----
  {
    id: 'niimi-gon', shelf: 'jp', icon: '🦊', title: 'ごん狐', enTitle: 'Gon the Fox',
    author: '新美南吉', authorEn: 'Nankichi Niimi', year: 1932,
    aozora: 'https://www.aozora.gr.jp/cards/000121/card628.html',
    blurb: 'ひとりぼっちの小狐ごんは、いたずらばかり。ある秋の日、兵十のびくからうなぎを盗んでしまう。',
    mood: ['ほろり'],
    sections: range(4),
    notes: 'data/works/niimi-gon/notes.js'
  },

  // ============ 仮収録（動作確認用） ============
  {
    id: 'kokoro', shelf: 'trial', icon: '🫀', title: 'こころ', enTitle: 'Kokoro',
    author: '夏目漱石', authorEn: 'Natsume Soseki', year: 1914,
    aozora: 'https://www.aozora.gr.jp/cards/000148/card773.html',
    blurb: '鎌倉の海で出会った「先生」。その心の奥にしまわれた過去とは。漱石の代表作（長編）。',
    mood: ['ずしん'],
    sections: range(55),
    parts: [
      { from: '001', ja: '上　先生と私', en: 'Sensei and I' },
      { from: '019', ja: '中　両親と私', en: 'My Parents and I' },
      { from: '028', ja: '下　先生と遺書', en: "Sensei's Testament" }
    ]
  },
  {
    id: 'tono', shelf: 'trial', icon: '⛰️', title: '遠野物語', enTitle: 'Tales of Tono',
    author: '柳田國男', authorEn: 'Kunio Yanagita', year: 1910,
    aozora: 'https://www.aozora.gr.jp/cards/001566/card52504.html',
    blurb: '岩手・遠野に伝わる山の神、河童、ザシキワラシ……。柳田國男が書きとめた百十九の小さな話。',
    mood: ['ふしぎ'],
    sections: range(15),
    titles: 'data/works/tono/titles.js',
    sectionLabels: { '001': '序文' },
    headingUnit: '話', headingEn: 'Story'
  },
  {
    id: 'romeo', shelf: 'trial', icon: '🌹', title: 'ロミオとヂュリエット', enTitle: 'Romeo and Juliet',
    author: 'シェークスピア', translator: '坪内逍遥', authorEn: 'William Shakespeare',
    orig: 'Romeo and Juliet', year: 1597,
    aozora: 'https://www.aozora.gr.jp/cards/000264/card42773.html',
    blurb: '敵どうしの家に生まれた若い二人の恋。坪内逍遥の訳で読む、シェイクスピアの悲劇（戯曲）。ト書きも訳注もそのまま、全五幕を通して読めます。',
    mood: ['ほろり'],
    sections: range(34),
    sectionLabels: {
      '001': '登場人名・序詞',
      '002': '第一幕 第一場（一）', '003': '第一幕 第一場（二）', '004': '第一幕 第二場', '005': '第一幕 第三場',
      '006': '第一幕 第四場', '007': '第一幕 第五場（一）', '008': '第一幕 第五場（二）',
      '009': '第二幕 序詞・第一場', '010': '第二幕 第二場（一）', '011': '第二幕 第二場（二）', '012': '第二幕 第三場',
      '013': '第二幕 第四場（一）', '014': '第二幕 第四場（二）', '015': '第二幕 第五場', '016': '第二幕 第六場',
      '017': '第三幕 第一場（一）', '018': '第三幕 第一場（二）', '019': '第三幕 第二場', '020': '第三幕 第三場',
      '021': '第三幕 第四場', '022': '第三幕 第五場（一）', '023': '第三幕 第五場（二）',
      '024': '第四幕 第一場', '025': '第四幕 第二場', '026': '第四幕 第三場', '027': '第四幕 第四場',
      '028': '第四幕 第五場（一）', '029': '第四幕 第五場（二）',
      '030': '第五幕 第一場', '031': '第五幕 第二場',
      '032': '第五幕 第三場（一）', '033': '第五幕 第三場（二）', '034': '第五幕 第三場（三）'
    },
    notes: 'data/works/romeo/notes.js'
  }
];
})();
