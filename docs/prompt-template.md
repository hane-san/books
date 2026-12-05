# 生成用プロンプト（Claude / ChatGPT に渡す）

## A. 章ファイルの英語を埋める

`tools/aozora-split.mjs` で作った `data/works/<id>/NNN.js`（英語欄が空）を1ファイルずつ渡します。

```text
以下は青空文庫の作品を1文ずつに区切った対訳データです。
各行は ["日本語", "英語"] で、英語が空になっています。英語を埋めてください。

ルール:
- 行数・行の順番・日本語の文字列は一切変えない（追加・削除・結合・分割しない）
- ["一","1"] のような見出し行（漢数字だけ＋算用数字だけ）はそのまま
- 英語は読みやすい現代イギリス英語。仕事でもそのまま使える自然さを優先
- 英国式つづり（colour, centre, travelled, realise, grey など）
- 会話の引用符は “ ”、引用の中の引用は ‘ ’
- 単位はメートル法に換算（十里 → some forty kilometres）
- 人名はヘボン式・長音記号なし（Natsume Soseki）
- 使い回せる表現を **太字** で囲む（全体の1〜2割の行に、1行0〜2個まで）
- 出力はファイル全体（window.STORY_SECTIONS=… から最後まで）をそのまま返す

<ここに NNN.js の中身を貼る>
```

返ってきたら上書き保存して `node tools/build.mjs` で検査。

## B. メモ（人名辞典など）を作る

作品の全章（または人物の出てくる章）を渡して `data/works/<id>/notes.js` を作ります。

```text
次の作品の「人物・用語メモ」を、下の形式の JavaScript で作ってください。
読書中に横から引き出して参照する人名辞典です。

形式:
window.BOOK_NOTES = window.BOOK_NOTES || {};
window.BOOK_NOTES['<作品ID>'] = {
  title: '人物・用語メモ',
  groups: [
    { label: '人物', items: [
      { ja: '本文に出てくる表記', en: '英語での呼び名', aliases: ['別表記', '英語名'], desc: '日本語の説明', descEn: 'English description' }
    ]},
    { label: '地名', items: [ … ] },
    { label: '語句', items: [ … ] }
  ]
};

ルール:
- ja は本文の日本語に実際に出てくる文字列にする（これで「この画面に登場」を自動判定する）
- 英語訳で使われている名前は aliases に入れる
- desc は初登場の時点で分かる範囲だけ書き、結末や後半の展開に触れない（ネタバレ禁止）
- 英語は英国式つづり
- 人物は登場順に並べる

<ここに本文データを貼る>
```

保存したら `data/catalog.js` の作品に `notes: 'data/works/<id>/notes.js'` を足して `node tools/build.mjs`。
各項目の初登場位置はビルドが本文から自動で計算し、「ネタバレ防止」に使います。
