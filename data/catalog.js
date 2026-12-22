// 作品カタログ（手で編集するファイル）
// ------------------------------------------------------------
// 棚（BOOKS_SHELVES）＝本棚の見出し。作品の shelf で振り分ける（並び順は棚の定義順→カタログ順）。
//   short＝棚のタブに出す短い名前。byAuthor: true なら棚の中を作者ごとの小見出しにする。
//   collapsed: true なら「次の作品」の案内を、その棚の中だけで続ける。
window.BOOKS_SHELVES = [
  { id: 'ru', ja: 'ロシア短編', short: 'ロシア', en: 'Russian Short Stories', byAuthor: true,
    note: '一話10〜20分ほどが中心。迷ったら、短くてくすっと笑える「富籤」か、心あたたまる「百姓マレイ」から。' },
  { id: 'eu', ja: 'ヨーロッパ短編', short: 'ヨーロッパ', en: 'European Short Stories', byAuthor: true,
    note: 'カフカの掌編から、モーパッサン・アンデルセンの名作まで。迷ったら、数分で読める「皇帝の使者」か、結末が有名な「頸飾り」から。' },
  { id: 'as', ja: 'アジア文学', short: 'アジア', en: 'Asian Literature', byAuthor: true,
    note: 'ブッダの言葉『法句経』、孔子の『論語』、司馬遷の『史記』列伝、ペルシアの四行詩『ルバイヤート』、明・清の怪異譚から、魯迅の「狂人日記」「薬」「阿Q正伝」、ベンガルのタゴール、朝鮮の李孝石まで。迷ったら、数分で読める「些細な事件」か、名作「故郷」から。' },
  { id: 'jp', ja: '日本の短編', short: '日本', en: 'Japanese Short Stories', byAuthor: true,
    note: '鴎外・芥川から賢治・南吉まで。迷ったら、7分ほどで読める「蜘蛛の糸」か「蜜柑」から。' },
  { id: 'long', ja: '長編・説話・戯曲', short: '長編', en: 'Longer Works',
    note: '何日かかけて少しずつ読む三作。どれも青空文庫の全文です。迷ったら、一話が数行から読める「遠野物語」から。' }
];

// おすすめ（BOOKS_PICKS）＝本棚のいちばん上に出す読み方の案内。テーマごとの小見出し → 作品（id）と、なぜ読むか（why）。
//   why はネタバレしすぎない範囲で具体的に：どんな場面か・どこが読みどころか・どのくらいの長さか。
window.BOOKS_PICKS = {
  ja: 'はねさんへのおすすめ', en: 'Picks for Hane-san',
  note: 'テーマ別に選んだ入口です。',
  groups: [
    { label: '法と裁き', en: 'Law and Judgement', items: [
      { id: 'mori-takasebune',
        why: '弟の自殺を手伝って「弟殺し」で遠島になった喜助。護送役の同心庄兵衛は、お上から渡された二百文を「ありがたい」と胸に当てる喜助に驚き、これは本当に罪なのかと考え込みます。答えの出ない庄兵衛が最後に頼るのは「オオトリテエ」（お上の判断）。安楽死と刑罰の問題を、裁く側の迷いから描いた一編です。' },
      { id: 'maupassant-string',
        why: '市の日に道で糸くずを拾った老農アウシュコルンを、昔からの仇の馬具屋が「落とし物の手帳を拾うのを見た」と村長に訴えます。手帳が持ち主に戻っても疑いは晴れず、弁明すればするほど怪しまれる。証拠より評判がものを言う村の「推定有罪」を、ノルマンディーの方言まじりの会話で。' },
      { id: 'kafka-judgement',
        why: '婚約を遠くの友人に知らせるかどうか――父との何気ない会話が、いつの間にか審理に変わり、父は息子に「溺死を宣告する」と言い渡します。法廷も裁判官も出てこない「判決」。カフカが一晩で書き上げた出世作で、父の言い分の筋道がどこでねじれるかを追いながら読むと面白いです。' }
    ]},
    { label: '役人と「小さな人間」', en: 'Officials and the Little Man', items: [
      { id: 'overcoat',
        why: 'ペテルブルクの役所で一生清書を続ける「万年九等官」アカーキイ・アカーキエウィッチ。爪に火をともして新調した外套を奪われ、「有力な人物」に訴え出ますが……。官等が人の値打ちを決める帝政ロシアの役所と、脱線だらけの語り口が読みどころ。「小さな人間」の文学の出発点です。' },
      { id: 'pusongling-cricket',
        why: '宮中のこおろぎ合わせのために「献上せよ」の催促が上から下へ降りてきて、最後は村役を押しつけられた実直な成ひとりが背負わされます。期限に遅れて百叩き、占いの絵を頼りに虫探し……。末端に負担が集まる仕組みの描写が妙に生々しい、清代の寓話です。' },
      { id: 'luxun-kongyiji',
        why: '科挙に受からず、それでも長衫だけは脱げない書生・孔乙己。「窃書は盗みの数に入らない」と言い張り、茴香豆の「茴」の字の四通りの書き方を小僧に教えたがる姿は滑稽で、だからこそ痛ましい。帳場の黒板に残る「十九銭」の借りが、最後にじわりと効いてきます。' }
    ]},
    { label: '教養としてのアジア古典', en: 'Asian Classics Worth Knowing', items: [
      { id: 'dhammapada',
        why: 'ブッダの言葉と伝わる423の詩を、心・華・愚者・怒り・老い・道など26章に分けたもの。「世の中に怨は怨にて息むべきやう無し」（5偈）、「己を以て主とす、他に何ぞ主あらんや」（160偈）、そして禅寺の掛軸でもおなじみの七仏通誡偈「諸の惡を作さず、善を奉行し、自心を淨む、是れ諸佛の教なり」（183偈）。どこかで聞いた言葉の出どころが次々に見つかります。一偈ずつ短いので、一日一章でも。文語の荻原訳と平明な英語を並べると、意味がすっと入ってきます。' },
      { id: 'rongo',
        why: '「学びて時に之を習う」は、下村湖人の訳では「聖賢の道を学び、あらゆる機会に思索体験をつんで、それを自分の血肉とする。何と生き甲斐のある生活だろう」。「巧言令色すくなし仁」「故きを温ねて新しきを知る」「過ぎたるは猶及ばざるが如し」と、漢文の授業で覚えた句が、ふだんの日本語で次々に意味を取り戻します。昼寝をした宰予に「くさった木には彫刻は出来ない」と言い放ち、顔回の死には「天は私の希望を奪った」と泣き、晩春の川遊びを語る曾皙に「私も点の仲間になりたい」とため息をつく孔子。第十篇「郷党」では食べ方や着こなしまで弟子の目で描かれ、後半では門番に「だめなことがわかっていながら、思いきりわるくまだやっている人」と冷やかされて、「鳥や獣の仲間入りも出来まい」と答えます。法と情の問答なら、父の羊盗みを証言した息子をめぐる「父は子の為に隠し、子は父の為に隠す」（第三二〇章）も。各章の訳者註は右のメモで読めます。全二十篇・約2600行。' },
      { id: 'shiki-retsuden',
        why: '列伝七十巻の巻頭で、司馬遷はいきなり「天道是か非か」と問います。周の穀物を拒んで首陽山で餓死した伯夷・叔齊と、人の肉を食らいながら天寿を全うした盜跖――宮刑の屈辱を背負った歴史家の、自分自身への問いでもあります。続く管晏列伝では「我を生む者は父母、我を知る者は鮑子」の管鮑の交わりと「倉廩實ちて禮節を知る」、孫子呉起列伝では笑う宮女の隊長を本当に斬る孫武、かまどの数を日ごとに減らして龐涓を馬陵におびき出す孫臏、兵の膿を吸う呉起。故事成語の出どころが一気に揃う三篇、約290行です。' },
      { id: 'khayyam-rubaiyat',
        why: 'ハイヤームはセルジューク朝の暦の改定にも加わった当代一の天文学者・数学者。その人が四行詩では「われらはどこから来てどこへ行くやら？」と問い、答えの代わりに酒盃を差し出します。人の土が壺になり、また土に返る――壺つくりの仕事場の連作が白眉。一首四行なので一日数首ずつでも。小川亮作の訳はペルシア語の原典からの直訳で、19世紀のフィッツジェラルドの英訳とは別物です。' },
      { id: 'luxun-ah-q',
        why: '殴られれば「つまり子供に打たれたんだ」、賭けで稼いだ銀貨を巻き上げられれば自分の頬を張って「打ったのは自分、打たれたのはもう一人の自分」。阿Qの「精神勝利法」は、魯迅が当時の中国社会の弱さを笑いに包んで突きつけたもので、今では中国語の日常語です。後半は辛亥革命が村に届く話で、旦那衆が看板だけ掛け替えていく様子が痛烈。全九章、約990行。' },
      { id: 'luxun-madman',
        why: '年代のない歴史書を開くと、どの頁にも「仁道義徳」（仁義道徳）の文字。夜中まで眠らずに見つめていると、字と字の間から「食人」の二字が浮かんでくる――。1918年に雑誌『新青年』に載った、中国最初の本格的な口語小説とされる魯迅のデビュー作です。原文では序文だけが文語、日記本文が口語という書き分け。約270行で、阿Q正伝の前に読むと魯迅の問題意識がつかみやすくなります。' }
    ]},
    { label: 'アジアの歴史と土地', en: 'Asian History and Places', items: [
      { id: 'luxun-hometown',
        why: '家を引き払うため二十年ぶりに帰った故郷。記憶の中の閏土は、月夜の西瓜畑で猹を突く銀の頸輪の少年でしたが、再会した彼は「旦那さま」と頭を下げます。香炉と燭台、藁灰といった具体的な物から、民国初期の農村の暮らしが見えてくる一編。結びの「地上にはもともと路はあるものではない」の一節も有名です。' },
      { id: 'leehyoseok-buckwheat',
        why: '江原道の五日市を驢馬で渡り歩く行商人たち。月夜の峠道で、許生員は蓬坪の水車小屋でのただ一度の恋を語り、若い童伊は父を知らない身の上を明かします。塩をふりかけたような蕎麦の花の描写が美しく、最後の数行でそれまでの何気ない描写がつながる、よく計算された短編。蓬坪では今も毎年秋に作家の名を冠した祭りが開かれます。' },
      { id: 'nakajima-sangetsuki',
        why: '唐の天宝年間、隴西の秀才李徴は官吏の職を捨てて詩人を目指し、挫折の末に虎になります。山中で旧友の袁傪に語る「臆病な自尊心と、尊大な羞恥心」の独白が核心。漢文訓読調のきびきびした日本語が、英語ではどれだけ平明になるかを見比べるのも一興です。' },
      { id: 'quyou-peony-lantern',
        why: '元宵節の夜、牡丹の燈籠を提げた小女と美女が通りかかる。隣の老人が壁の穴から覗くと、男の隣にいたのは紅白粉を塗った骸骨――。浅井了意『伽婢子』を経て三遊亭円朝の『怪談牡丹燈籠』になった話の原典で、最後に道士が亡霊たちを裁き、判決文まで書かせるのが中国らしいところ。' },
      { id: 'tono',
        why: '早池峯・六角牛の山々、オシラサマ、ザシキワラシ、老人を追いやったという蓮台野……。遠野の人・佐々木鏡石（喜善）が語った話を柳田國男が書きとめた119話です。地名の多くが今も残っているので、遠野を歩く前の予習にぴったり。一話数行から拾い読みできます。' }
    ]},
    { label: '短くて忘れがたい', en: 'Short but Unforgettable', items: [
      { id: 'luxun-incident',
        why: '北京の冬の朝、雇った人力車が老女を引っかける。「何でもないよ、早く行ってくれ」とせかす「わたし」と、黙って老女を派出所へ連れていく車夫。車夫の背中がだんだん大きく見えてくる場面と、思わず銅貨を一掴み渡してしまった自分への問いが残ります。' },
      { id: 'kafka-messenger',
        why: '臨終の皇帝が「君」ひとりに伝言を託し、使者は走り出すけれど、中庭、階段、また宮殿……と永遠に外へ出られません。3分で読めるカフカの掌編。息の長い日本語の文を、英語ではどこで区切っているかに注目すると、訳の工夫がよく見えます。' },
      { id: 'dostoevsky-marey',
        why: '復活祭のシベリアの監獄で、囚人たちの荒れように嫌気がさした「わたし」は、九つの夏の記憶を思い出します。狼が来ると怯えた少年の唇に、農奴マレイが泥だらけの太い指でそっと触れてなだめてくれたこと。ドストエフスキー自身の流刑体験にもとづく、短くて温かい回想です。' }
    ]},
    { label: '英語で味わう', en: 'For the English', items: [
      { id: 'romeo',
        why: '逍遥の歌舞伎調の台詞（「そりゃ實か？」）と、現代のイギリス英語を一行ずつ並べて読めます。台詞が短く、ト書きは現在形（Romeo enters.）なので音読の練習にも。全部は長いので、まずは第二幕第二場、いわゆるバルコニーの場からでも。' }
    ]}
  ]
};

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

  // ============ アジア文学 ============
  // 作者は生年順（釈尊（伝） → ハイヤーム → 瞿佑 → 蒲松齢 → タゴール → 魯迅 → 李孝石）、作者の中は発表年順
  {
    id: 'dhammapada', shelf: 'as', icon: '☸️', title: '法句経', enTitle: 'The Dhammapada',
    author: '釈尊（伝）', authorEn: 'The Buddha (attributed)', translator: '荻原雲来',
    orig: 'Dhammapada（パーリ語）',
    aozora: 'https://www.aozora.gr.jp/cards/001529/card45958.html',
    blurb: '「世の中に怨は怨にて息むべきやう無し」――ブッダの言葉と伝わる423の詩を、心・華・愚者・怒り・老い・道など26の章にまとめた、最も古い仏典のひとつ。荻原雲来がパーリ語から訳した文語訳（1935年）で。',
    mood: ['しみじみ'],
    sections: range(27),
    sectionLabels: {
      '001': '第一 雙敍の部（1–20）',
      '002': '第二 不放逸の部（21–32）',
      '003': '第三 心の部（33–43）',
      '004': '第四 華の部（44–59）',
      '005': '第五 愚闇の部（60–75）',
      '006': '第六 賢哲の部（76–89）',
      '007': '第七 阿羅漢の部（90–99）',
      '008': '第八 千の部（100–115）',
      '009': '第九 惡行の部（116–128）',
      '010': '第十 刀杖の部（129–145）',
      '011': '第十一 老耄の部（146–156）',
      '012': '第十二 己身の部（157–166）',
      '013': '第十三 世俗の部（167–178）',
      '014': '第十四 佛陀の部（179–196）',
      '015': '第十五 安樂の部（197–208）',
      '016': '第十六 愛好の部（209–220）',
      '017': '第十七 忿怒の部（221–234）',
      '018': '第十八 塵垢の部（235–255）',
      '019': '第十九 住法の部（256–272）',
      '020': '第二十 道の部（273–289）',
      '021': '第二十一 雜の部（290–305）',
      '022': '第二十二 地獄の部（306–319）',
      '023': '第二十三 象の部（320–333）',
      '024': '第二十四 愛欲の部（334–359）',
      '025': '第二十五 比丘の部（360–382）',
      '026': '第二十六 婆羅門の部（383–403）',
      '027': '第二十六 婆羅門の部（404–423）'
    },
    headingUnit: '偈', headingEn: 'Verse',
    notes: 'data/works/dhammapada/notes.js'
  },
  {
    id: 'rongo', shelf: 'as', icon: '🎋', title: '論語', enTitle: 'The Analects',
    author: '孔子と門人', authorEn: 'Confucius and his disciples', translator: '下村湖人',
    orig: '論語（下村湖人「現代訳論語」）',
    aozora: 'https://www.aozora.gr.jp/cards/001097/card43785.html',
    blurb: '「朝に真実の道をきき得たら、夕には死んでも思い残すことはない」――孔子と門人たちの言葉を、下村湖人が平明な口語に移した「現代訳論語」で。「巧言令色」「温故知新」「十五にして学に志す」から「過ぎたるは猶及ばざるが如し」「己の欲せざる所は人に施すこと勿れ」まで、学而から堯曰までの全二十篇・499章。各章の訳者註は人物・用語メモに。',
    mood: ['しみじみ'],
    sections: range(52),
    sectionLabels: {
      '001': '学而第一（1–10）', '002': '学而第一（11–16）', '003': '為政第二（17–30）',
      '004': '為政第二（31–40）', '005': '八佾第三（41–48）', '006': '八佾第三（49–60）',
      '007': '八佾第三（61–66）', '008': '里仁第四（67–78）', '009': '里仁第四（79–92）',
      '010': '公冶長第五（93–100）', '011': '公冶長第五（101–109）', '012': '公冶長第五（110–119）',
      '013': '雍也第六（120–125）', '014': '雍也第六（126–135）', '015': '雍也第六（136–147）',
      '016': '述而第七（148–160）', '017': '述而第七（161–173）', '018': '述而第七（174–184）',
      '019': '泰伯第八（185–192）', '020': '泰伯第八（193–205）', '021': '子罕第九（206–215）',
      '022': '子罕第九（216–227）', '023': '子罕第九（228–235）', '024': '郷党第十（236–243）',
      '025': '郷党第十（244–253）', '026': '先進第十一（254–266）', '027': '先進第十一（267–276）',
      '028': '先進第十一（277–278）', '029': '顔淵第十二（279–284）', '030': '顔淵第十二（285–294）',
      '031': '顔淵第十二（295–302）', '032': '子路第十三（303–310）', '033': '子路第十三（311–321）',
      '034': '子路第十三（322–332）', '035': '憲問第十四（333–345）', '036': '憲問第十四（346–357）',
      '037': '憲問第十四（358–371）', '038': '憲問第十四（372–379）', '039': '衛霊公第十五（380–389）',
      '040': '衛霊公第十五（390–406）', '041': '衛霊公第十五（407–420）', '042': '季氏第十六（421–425）',
      '043': '季氏第十六（426–434）', '044': '陽貨第十七（435–441）', '045': '陽貨第十七（442–452）',
      '046': '陽貨第十七（453–460）', '047': '微子第十八（461–466）', '048': '微子第十八（467–471）',
      '049': '子張第十九（472–485）', '050': '子張第十九（486–496）', '051': '堯曰第二十（497）',
      '052': '堯曰第二十（498–499）'
    },
    headingUnit: '章', headingEn: 'Chapter',
    notes: 'data/works/rongo/notes.js'
  },
  {
    id: 'shiki-retsuden', shelf: 'as', icon: '🏹', title: '史記列伝（抄）', enTitle: 'Records of the Grand Historian',
    author: '司馬遷', authorEn: 'Sima Qian', translator: '箭内亙',
    orig: '『史記』列伝より 伯夷列伝・管晏列伝・孫子呉起列伝',
    aozora: 'https://www.aozora.gr.jp/cards/001524/card51921.html',
    blurb: '「天道是か非か」――善人が餓え悪人が栄える世に問いを投げる「伯夷列伝」、管鮑の交わりと晏子の御者の妻の「管晏列伝」、宮中の美女を兵に仕立てる孫武・かまどを減らして敵を誘う孫臏・兵の膿を吸う呉起の「孫子呉起列伝」。青空文庫『国訳史記列伝』の第一・第二・第五を、箭内亙の書き下し文で。',
    mood: ['胸あつ', 'ずしん'],
    sections: range(7),
    sectionLabels: {
      '001': '伯夷列伝', '002': '管晏列伝（管仲）', '003': '管晏列伝（晏子）',
      '004': '孫子呉起列伝（孫武）', '005': '孫子呉起列伝（孫臏）',
      '006': '孫子呉起列伝（呉起・一）', '007': '孫子呉起列伝（呉起・二）'
    },
    notes: 'data/works/shiki-retsuden/notes.js'
  },
  {
    id: 'khayyam-rubaiyat', shelf: 'as', icon: '🍷', title: 'ルバイヤート', enTitle: 'Rubaiyat',
    author: 'オマル・ハイヤーム', authorEn: 'Omar Khayyam', translator: '小川亮作',
    orig: "Ruba'iyat", year: 1131,
    aozora: 'https://www.aozora.gr.jp/cards/000288/card1760.html',
    blurb: '十一世紀ペルシアの天文学者・数学者が残した四行詩。「どこから来て、どこへ行くのか」という問いと、酒と今この一瞬への賛歌。ペルシア語の原典から訳した143首を、八つの主題に分けて。',
    mood: ['しみじみ'],
    sections: range(12),
    sectionLabels: {
      '001': '解き得ぬ謎（1–15）', '002': '生きのなやみ（16–25）', '003': '太初のさだめ（26–34）',
      '004': '万物流転（35–45）', '005': '万物流転（46–56）', '006': '無常の車（57–73）',
      '007': 'ままよ、どうあろうと（74–87）', '008': 'ままよ、どうあろうと（88–100）', '009': 'むなしさよ（101–107）',
      '010': '一瞬をいかせ（108–119）', '011': '一瞬をいかせ（120–131）', '012': '一瞬をいかせ（132–143）'
    },
    headingUnit: '首', headingEn: 'Quatrain',
    notes: 'data/works/khayyam-rubaiyat/notes.js'
  },
  {
    id: 'quyou-peony-lantern', shelf: 'as', icon: '🏮', title: '牡丹燈記', enTitle: 'The Peony Lantern',
    author: '瞿佑', authorEn: 'Qu You', translator: '岡本綺堂',
    orig: '牡丹燈記（『剪灯新話』）', year: 1378,
    aozora: 'https://www.aozora.gr.jp/cards/001078/card4999.html',
    blurb: '元宵の夜、牡丹の燈籠を提げた小女に導かれて現れた美女。男は毎晩通ってくる彼女に夢中になるが……。日本の怪談『牡丹燈籠』のもとになった明代の話を、岡本綺堂の訳で。',
    mood: ['ぞくっと'],
    sections: range(2),
    notes: 'data/works/quyou-peony-lantern/notes.js'
  },
  {
    id: 'pusongling-cricket', shelf: 'as', icon: '🦗', title: '促織', enTitle: 'The Cricket',
    author: '蒲松齢', authorEn: 'Pu Songling', translator: '田中貢太郎',
    orig: '促織（『聊斎志異』）', year: 1679,
    aozora: 'https://www.aozora.gr.jp/cards/001051/card4938.html',
    blurb: '宮中で流行るこおろぎ合わせのために、村役を押しつけられた実直な男が、一匹の虫を探して追い詰められていく。清代の怪異譚集『聊斎志異』から、役人の強欲を皮肉る一編。',
    mood: ['ふしぎ'],
    sections: range(3),
    notes: 'data/works/pusongling-cricket/notes.js'
  },
  {
    id: 'pusongling-peach', shelf: 'as', icon: '🍑', title: '偸桃', enTitle: 'Stealing a Peach',
    author: '蒲松齢', authorEn: 'Pu Songling', translator: '田中貢太郎',
    orig: '偸桃（『聊斎志異』）', year: 1679,
    aozora: 'https://www.aozora.gr.jp/cards/001051/card4943.html',
    blurb: '立春の祭りの日、役人に「桃を取ってこい」と命じられた大道芸人は、縄を天へ投げ上げて子どもを登らせる。作者が少年の日に見たという、奇術の一部始終。',
    mood: ['ふしぎ'],
    sections: range(2),
    notes: 'data/works/pusongling-peach/notes.js'
  },
  {
    id: 'tagore-subha', shelf: 'as', icon: '🪷', title: '唖娘スバー', enTitle: 'Subha',
    author: 'タゴール', authorEn: 'Rabindranath Tagore', translator: '宮本百合子',
    orig: 'Subha', year: 1893,
    aozora: 'https://www.aozora.gr.jp/cards/001075/card15956.html',
    blurb: 'ベンガルの川辺の村に生まれた、口のきけない娘スバー。言葉の代わりに大きな黒い眼で、牛や川と心を通わせて育つ。アジア初のノーベル文学賞作家の短編を、宮本百合子の訳で。',
    mood: ['ほろり'],
    sections: range(4),
    notes: 'data/works/tagore-subha/notes.js'
  },
  {
    id: 'luxun-madman', shelf: 'as', icon: '📔', title: '狂人日記', enTitle: 'A Madman\'s Diary',
    author: '魯迅', authorEn: 'Lu Xun', translator: '井上紅梅',
    orig: '狂人日記', year: 1918,
    aozora: 'https://www.aozora.gr.jp/cards/001124/card42936.html',
    blurb: '「おれは食われるのではないか」――村人の目つき、医者の脈の取り方、兄の言葉。何もかもが自分を狙う企みに見えてくる男の日記十三章。中国最初の本格的な口語小説とされる、魯迅のデビュー作。',
    mood: ['ぞくっと', 'ずしん'],
    sections: range(7),
    sectionLabels: { '001': '序・一・二' },
    notes: 'data/works/luxun-madman/notes.js'
  },
  {
    id: 'luxun-kongyiji', shelf: 'as', icon: '🍶', title: '孔乙己', enTitle: 'Kong Yiji',
    author: '魯迅', authorEn: 'Lu Xun', translator: '井上紅梅',
    orig: '孔乙己', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/001124/card42938.html',
    blurb: '村の酒場で、ただ一人長衫を着たまま立ち飲みする落第書生・孔乙己。漢文まじりの言い訳で笑い者にされる彼を、酒場の小僧の目から描いた魯迅初期の名短編。',
    mood: ['ずしん'],
    sections: range(3),
    notes: 'data/works/luxun-kongyiji/notes.js'
  },
  {
    id: 'luxun-medicine', shelf: 'as', icon: '🫖', title: '薬', enTitle: 'Medicine',
    author: '魯迅', authorEn: 'Lu Xun', translator: '井上紅梅',
    orig: '药', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/001124/card42937.html',
    blurb: '夜明け前の丁字街。茶館の主人・華老栓は、肺病の息子に効くという「薬」を、銀貨と引き換えに受け取る。その「薬」の出どころをめぐる茶館の噂話と、清明節の墓地の場面。',
    mood: ['ぞくっと', 'ずしん'],
    sections: range(4),
    notes: 'data/works/luxun-medicine/notes.js'
  },
  {
    id: 'luxun-incident', shelf: 'as', icon: '🌬️', title: '些細な事件', enTitle: 'A Small Incident',
    author: '魯迅', authorEn: 'Lu Xun', translator: '井上紅梅',
    orig: '一件小事', year: 1919,
    aozora: 'https://www.aozora.gr.jp/cards/001124/card43019.html',
    blurb: '北風の朝、雇った人力車が老女を引っかけた。「何でもないよ、早く行ってくれ」とせかす「わたし」をよそに、車夫は老女を支えて歩き出す。数分で読める小品。',
    mood: ['しみじみ'], start: true,
    sections: range(1),
    notes: 'data/works/luxun-incident/notes.js'
  },
  {
    id: 'luxun-hometown', shelf: 'as', icon: '🌕', title: '故郷', enTitle: 'My Old Home',
    author: '魯迅', authorEn: 'Lu Xun', translator: '佐藤春夫',
    orig: '故郷', year: 1921,
    aozora: 'https://www.aozora.gr.jp/cards/001124/card59433.html',
    blurb: '家を引き払うため二十年ぶりに帰った故郷で、少年の日の英雄・閏土と再会した「私」。彼の口から出た「旦那さま」の一言が、二人の間の壁を告げる。日本の国語教科書でもおなじみの名作を、佐藤春夫の訳で。',
    mood: ['しみじみ'], start: true,
    sections: range(5),
    notes: 'data/works/luxun-hometown/notes.js'
  },
  {
    id: 'luxun-ah-q', shelf: 'as', icon: '⭕', title: '阿Q正伝', enTitle: 'The True Story of Ah Q',
    author: '魯迅', authorEn: 'Lu Xun', translator: '井上紅梅',
    orig: '阿Q正伝', year: 1921,
    aozora: 'https://www.aozora.gr.jp/cards/001124/card42934.html',
    blurb: '殴られても「つまり子供に打たれたんだ」と心の中で勝ちにしてしまう日雇いの阿Q。辛亥革命の噂が小さな村に届いたとき、彼も「謀叛」に憧れはじめるが……。魯迅の代表作を全九章の全文で。',
    mood: ['くすっと', 'ずしん'],
    sections: range(24),
    sectionLabels: {
      '001': '第一章 序（1）', '002': '第一章 序（2）',
      '003': '第二章 優勝記略（1）', '004': '第二章 優勝記略（2）', '005': '第二章 優勝記略（3）',
      '006': '第三章 続優勝記略（1）', '007': '第三章 続優勝記略（2）',
      '008': '第四章 恋愛の悲劇（1）', '009': '第四章 恋愛の悲劇（2）', '010': '第四章 恋愛の悲劇（3）',
      '011': '第五章 生計問題（1）', '012': '第五章 生計問題（2）',
      '013': '第六章 中興から末路へ（1）', '014': '第六章 中興から末路へ（2）', '015': '第六章 中興から末路へ（3）',
      '016': '第七章 革命（1）', '017': '第七章 革命（2）', '018': '第七章 革命（3）',
      '019': '第八章 革命を許さず（1）', '020': '第八章 革命を許さず（2）', '021': '第八章 革命を許さず（3）',
      '022': '第九章 大団円（1）', '023': '第九章 大団円（2）', '024': '第九章 大団円（3）'
    },
    notes: 'data/works/luxun-ah-q/notes.js'
  },
  {
    id: 'leehyoseok-buckwheat', shelf: 'as', icon: '🌼', title: '蕎麦の花の頃', enTitle: 'When the Buckwheat Blooms',
    author: '李孝石', authorEn: 'Lee Hyo-seok',
    orig: '메밀꽃 필 무렵', year: 1936,
    aozora: 'https://www.aozora.gr.jp/cards/001653/card54261.html',
    blurb: '月夜の峠道、驢馬を連れた行商人の許生員が、若い仲間に生涯ただ一度の恋を語る。白い蕎麦の花の中を行く三人の道中。朝鮮近代文学の名作を、作者自身の日本語訳で。',
    mood: ['しみじみ'],
    sections: range(6),
    notes: 'data/works/leehyoseok-buckwheat/notes.js'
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

  // ============ 長編・説話・戯曲 ============
  {
    id: 'romeo', shelf: 'long', icon: '🌹', title: 'ロミオとヂュリエット', enTitle: 'Romeo and Juliet',
    author: 'シェークスピア', translator: '坪内逍遥', authorEn: 'William Shakespeare',
    orig: 'Romeo and Juliet', year: 1597,
    aozora: 'https://www.aozora.gr.jp/cards/000264/card42773.html',
    blurb: '敵どうしの家に生まれた若い二人の恋。シェイクスピアの悲劇を、逍遥の格調高い戯曲訳で。全五幕、ト書きも訳注もそのまま。',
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
  },
  {
    id: 'tono', shelf: 'long', icon: '⛰️', title: '遠野物語', enTitle: 'Tales of Tono',
    author: '柳田國男', authorEn: 'Kunio Yanagita', year: 1910,
    aozora: 'https://www.aozora.gr.jp/cards/001566/card52504.html',
    blurb: '岩手・遠野に伝わる山の神、河童、ザシキワラシ……。柳田國男が書きとめた百十九の小さな話。一話ずつの拾い読みにも。',
    mood: ['ふしぎ'], start: true,
    sections: range(15),
    titles: 'data/works/tono/titles.js',
    sectionLabels: { '001': '序文' },
    headingUnit: '話', headingEn: 'Story'
  },
  {
    id: 'kokoro', shelf: 'long', icon: '🫀', title: 'こころ', enTitle: 'Kokoro',
    author: '夏目漱石', authorEn: 'Natsume Soseki', year: 1914,
    aozora: 'https://www.aozora.gr.jp/cards/000148/card773.html',
    blurb: '鎌倉の海で出会った「先生」。その心の奥にしまわれた過去とは。上・中・下の三部からなる漱石の代表作を全文で。',
    mood: ['ずしん'],
    sections: range(55),
    parts: [
      { from: '001', ja: '上　先生と私', en: 'Sensei and I' },
      { from: '019', ja: '中　両親と私', en: 'My Parents and I' },
      { from: '028', ja: '下　先生と遺書', en: "Sensei's Testament" }
    ]
  }
];
})();
