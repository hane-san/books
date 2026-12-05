// メモ（人名辞典・用語集）の見本：走れメロス
// ------------------------------------------------------------
// 読書中に右→左フリックで開くパネルに表示される。形式は docs/data-format.md。
//   ja      : 見出し語（本文の日本語にこの文字列が出てくると「この画面に登場」に自動で上がる）
//   aliases : 別表記（英語名など）。本文の日本語・英語どちらに出ても一致とみなす
//   en      : 英語での呼び名（タップするとイギリス英語で読み上げ）
//   desc    : 説明（日本語）。ネタバレしない程度に
//   descEn  : （任意）英語の説明
// 初登場の通し番号は tools/build.mjs が本文から自動計算し、
// 「ネタバレ防止」ON のときはまだ読んでいない項目を隠す。
window.BOOK_NOTES = window.BOOK_NOTES || {};
window.BOOK_NOTES['melos'] = {
  title: '人物・用語メモ',
  groups: [
    {
      label: '人物',
      items: [
        { ja: 'メロス', en: 'Melos', aliases: ['Melos'], desc: '村の牧人。政治はわからないが、邪悪には人一倍敏感。', descEn: 'A shepherd from a small village with a strong sense of justice.' },
        { ja: '妹', en: 'his sister', desc: 'メロスと二人暮らしの、内気な十六歳の妹。結婚を控えている。', descEn: "Melos's shy sixteen-year-old sister." },
        { ja: '花婿', en: 'the bridegroom', desc: '妹の結婚相手。村の律気な牧人。', descEn: 'An honest young shepherd from the village.' },
        { ja: 'セリヌンティウス', en: 'Selinuntius', aliases: ['Selinuntius'], desc: 'メロスの竹馬の友。シラクスの市で石工をしている。', descEn: "Melos's close friend from childhood; a stonemason in Syracuse." },
        { ja: 'ディオニス', en: 'King Dionysius', aliases: ['Dionysius'], desc: 'シラクスの王。人を信じられず、次々と人を殺している暴君。', descEn: 'The king of Syracuse, a tyrant who trusts no one.' },
        { ja: 'フィロストラトス', en: 'Philostratus', aliases: ['Philostratus'], desc: 'セリヌンティウスの弟子。', descEn: 'A disciple of Selinuntius.' },
        { ja: '老爺', en: 'the old man', desc: 'メロスが町で出会い、王のことを尋ねた老人。', descEn: 'An old man in the city whom Melos questions about the king.' }
      ]
    },
    {
      label: '地名',
      items: [
        { ja: 'シラクス', en: 'Syracuse', aliases: ['Syracuse'], desc: '王の治める市。メロスの村から十里（約40km）。', descEn: 'The city ruled by the king, some forty kilometres from Melos’s village.' }
      ]
    },
    {
      label: '語句',
      items: [
        { ja: '邪智暴虐', en: 'cruel and ruthless', desc: '悪知恵が働き、乱暴でむごいこと。', descEn: 'cunning, cruel and violent' },
        { ja: '竹馬の友', en: 'a close friend from childhood', desc: '幼なじみ。竹馬で一緒に遊んだ仲。', descEn: 'a friend since childhood' },
        { ja: '十里', en: 'some forty kilometres', desc: '一里は約3.9km。英語ではメートル法に直して訳している。', descEn: 'One ri is about 3.9 km.' },
        { ja: '人質', en: 'hostage', aliases: ['hostage'], desc: '約束を守る保証として身柄を預けられる人。', descEn: 'a person held as a guarantee' },
        { ja: '磔', en: 'crucifixion', aliases: ['crucif'], desc: 'はりつけ。罪人を柱に縛り付ける刑罰。', descEn: 'execution by being bound to a cross' },
        { ja: '濁流', en: 'a muddy torrent', desc: '濁って激しく流れる水。', descEn: 'a fast, muddy flow of water' }
      ]
    }
  ]
};
