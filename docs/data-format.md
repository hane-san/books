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
  [`メロスは激怒した。`,`Melos was furious.`],
  [`一`,`1`],                                   // 見出し行（番号・音声の対象外）
  [`…`,`He **spent his days** playing the flute.`]
]};
```

- 文字列は `` `…` ``（バッククォート）でも `"…"` でも可。
- 参考アプリ（BizEnglish）の `data/<id>/NNN.js` はそのままコピーして使えます。

## 番号

- **通し番号**：作品全体で、見出し行を除いた何番目のブロックか（1始まり）。
- **章内番号**：その章の何番目か / 章のブロック数。
- 本文を直すと番号はずれます。読書位置は「章ID＋章内の行」で保存しているので、番号がずれても続きから読めます。

## カタログ（data/catalog.js）

| キー | 必須 | 内容 |
|---|---|---|
| `id` | ✓ | 英小文字のID（フォルダ名）。作者名を頭に（`chekhov-sleepy`） |
| `shelf` |  | 棚の id（`window.BOOKS_SHELVES` で定義。`ru`＝ロシア短編） |
| `icon` |  | 本棚の絵文字 |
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
