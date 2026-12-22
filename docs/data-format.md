# データ形式と作品の追加手順

## 作品を追加する流れ

```bash
# 1) 青空文庫のテキスト（ルビ付き .txt または .html）を区切って下書きを作る
node tools/aozora-split.mjs ~/Downloads/hashire_merosu.txt --id melos2 --rows 40

# 2) 英語を埋める
#    a) 作業表（通し番号<TAB>日本語）を書き出す
node tools/fill-en.mjs melos2 --dump > melos2.tsv
#    b) 各行の日本語を英語に置き換えたファイルを作り、流し込む（通し番号で対応づけ）
node tools/fill-en.mjs melos2 melos2-en.tsv
#    （docs/prompt-template.md の A のように章ファイルごと AI に渡してもよい）
# 3) data/catalog.js に作品を1エントリ追加（ツールが例を表示します）
# 4) 検査＋目次インデックス生成＋オフライン用の版数更新
node tools/build.mjs
```

`node tools/build.mjs` は **データを変えたら毎回** 実行してください（通し番号・目次・オフライン更新に必要）。

## ファイル構成

```text
data/catalog.js              作品カタログ（手で編集）
data/index.generated.js      自動生成：章ごとの行数・通し番号の起点・見出し・冒頭文・メモの初登場位置
data/works/<id>/001.js …     本文（1章1ファイル）
data/works/<id>/notes.js     メモ（任意）
data/works/<id>/titles.js    見出しの題名（任意。遠野物語の「題目」など）
tools/jisx0213.json          外字注記（第3水準1-94-55 など）→ Unicode の対応表（tools/gen-jisx0213.py で生成）
```

## 本文ファイル（参考アプリと同じ形式）

```js
window.STORY_SECTIONS=window.STORY_SECTIONS||{};
window.STORY_SECTIONS['melos:001']={id:'001',rows:[
  [`メロスは激怒した。`,`Melos was furious.`,1],   // 3つ目の 1 ＝原文でここから段落が始まる
  [`必ず、かの邪智暴虐の王を除かなければならぬと決意した。`,`He resolved …`],  // 同じ段落のつづき
  [`一`,`1`],                                   // 見出し行（番号・音声の対象外）
  [`…`,`He spent his days playing the flute.`,1]
]};
```

- 文字列は `` `…` ``（バッククォート）でも `"…"` でも可。
- **段落の印**：3つ目の要素 `1` は「原文でここから段落が始まる」（字下げで始まる地の文も、`「` で始まる会話も）。
  アプリでは1字下げ＋はっきりした区切り線で表示し、同じ段落の中の文どうしは淡い点線でつなぐ。
  `aozora-split.mjs` が自動で付ける。すでに英語まで入っている作品は `node tools/paras.mjs <id> <原文.txt> --write` で原文から付け直せる。
  印がひとつもない作品は従来どおりの表示。
- **章（ページ）の切れ目は段落の切れ目に**：`aozora-split.mjs` は段落の終わりでしか章を切らない。
  手で直したあとは `node tools/rechunk.mjs --all` で確認（段落の途中で切れている章を、章の数を変えずに近くの段落の頭へずらす）。
  段落が非常に長い作品は `--resplit` で章を作り直す（目安の3倍を超える段落だけは会話の切れ目で割り、アプリはその章の頭に「段落のつづき」と出す）。
- 参考アプリ（BizEnglish）の `data/<id>/NNN.js` はそのままコピーして使えます。

## 番号

- **通し番号**：作品全体で、見出し行を除いた何番目のブロックか（1始まり）。
- **章内番号**：その章の何番目か / 章のブロック数。
- 読書位置としおりは「章ID＋章内の行」と「通し番号」の両方で保存し、開くときは通し番号を優先する。
  章の区切り直し（rechunk）で行が隣の章へ移っても、同じ文に戻れる。本文の文を足したり削ったりすると通し番号がずれるので、公開後はなるべく避ける。

## カタログ（data/catalog.js）

| キー | 必須 | 内容 |
|---|---|---|
| `id` | ✓ | 英小文字のID（フォルダ名）。作者名を頭に（`chekhov-sleepy`） |
| `shelf` |  | 棚の id（`window.BOOKS_SHELVES` で定義。`ru`＝ロシア短編、`eu`＝ヨーロッパ短編、`as`＝アジア文学、`jp`＝日本の短編、`long`＝長編・説話・戯曲） |
| `icon` |  | 表紙の絵文字 |
| `blurb` |  | 本棚・作品紹介・「次の一冊」に出す短い紹介。ネタバレなしで1〜2文 |
| `mood` |  | 読み味の札の配列（`くすっと`・`しみじみ`・`ほろり`・`ぞくっと`・`ずしん`・`ふしぎ`・`ほっこり`・`胸あつ` から1〜2個） |
| `start` |  | `true` なら本棚に「はじめの一冊」の札（各棚1〜2作） |
| `title` / `enTitle` | ✓ | 作品名（日／英） |
| `author` / `authorEn` |  | 著者名 |
| `translator` |  | 日本語訳者（本棚に「神西清 訳」） |
| `orig` / `year` |  | 原題・発表年（目次の最後の出典欄） |
| `aozora` |  | 青空文庫の図書カードの URL（出典欄のリンク） |
| `sections` | ✓ | 章ファイルのIDの配列。`range(15)` で `'001'〜'015'` |
| `parts` |  | 部の区切り `[{from:'019', ja:'中　両親と私', en:'My Parents and I'}]` |
| `sectionLabels` |  | 章名を手で付けるとき `{ '001': '序文' }` |
| `headingUnit` / `headingEn` |  | 見出し行の単位（例：`'話'` / `'Story'`） |
| `titles` |  | 見出しの題名ファイル |
| `notes` |  | メモファイル |

棚は `data/catalog.js` 冒頭の `window.BOOKS_SHELVES` で定義します（`byAuthor: true` で棚の中を作者ごとの小見出しに、`collapsed: true` で最初は畳む）。

章名は指定しなければ見出し行から自動で付きます（例：「上 一・二」「第一〜八話」、見出しがない作品は「3 / 15」）。

## メモ（data/works/<id>/notes.js）

```js
window.BOOK_NOTES = window.BOOK_NOTES || {};
window.BOOK_NOTES['melos'] = {
  title: '人物・用語メモ',
  groups: [
    { label: '人物', items: [
      { ja: 'セリヌンティウス', en: 'Selinuntius', aliases: ['Selinuntius'],
        desc: 'メロスの竹馬の友。石工。', descEn: "Melos's close friend from childhood." }
    ]}
  ]
};
```

- `ja` / `aliases` が画面内の本文（日本語・英語）に出ていると「この画面に登場」に上がります。
- 初登場位置は `tools/build.mjs` が自動計算。手で決めたいときは `from: 通し番号` を書く。
- 「ネタバレ防止」ON のとき、まだ読んでいない位置で初登場する項目は隠れます。

## 見出しの題名（data/works/<id>/titles.js）

```js
window.STORY_TITLES=window.STORY_TITLES||{};
window.STORY_TITLES.tono={ "1": { topicJa:'地勢', topicEn:'Geography', ja:'遠野郷の地勢と村々', en:'The Tono Valley and Its Villages' } };
```

キーは見出し行の英語側の数字。
