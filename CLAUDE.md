# Aozora Reader — 作業メモ（Claude 向け）

青空文庫の日本語（左）× イギリス英語（右）を1文ずつ並べて読む PWA。ビルド不要の素の ES modules。
公開先：https://hane-san.github.io/books/ 。使うのは、はねさん本人（おもに iPhone、移動中・圏外でも）。

## 検査

- データかコードを変えたら `node tools/build.mjs`（警告0・エラー0にする）。`data/index.generated.js` と `sw.js` の版数が変わり、これがないと読者の端末に新しい版が届かない。
- 仕上げに `bash scripts/check.sh` を1回（データ・ESLint・部品・画面のテスト、約30秒）。同じものが、作業を終えるときの Stop フックと GitHub Actions でも走る。
- 途中は、変えた所に関係するテストだけ：`node --test tests/e2e/reading.test.mjs` など。通ったものを理由なく走らせ直さない。
- 画面で確かめる手順・テストの書き方は `/verify`。バグは、まず落ちるテストで再現してから直す。
- 検査が間違っている、必要なものに届かない、と思ったら、検査を緩めずに何が妨げかを伝える。

## 進め方

- 頼まれたことを、公開の確認まで止まらずに仕上げる。聞くのは、答えで仕上がりが変わるときと、公開済みの作品・読書の記録が失われうるときだけ。
- 途中で見つけた別の改善は、手を付けず最後に箇条書きで知らせる。
- 報告には確かめた証拠（テストの結果・公開の結果）を添え、確かめられなかった所（実機の音など）は、そうと書く。

## 公開（自動マージ）

1. `claude/<topic>` ブランチで作業する。始める前に `git fetch origin main && git merge origin/main`。
2. push すると `auto-merge.yml` が検査を通したうえで `main` に取り込み、Pages が数分で公開する。**つまり push ＝ 公開**。
3. まだ公開しないなら、コミットの**件名（1行目）**に `[wip]` か `[no-merge]`（本文に書いても効かない）。検査だけは走る。
4. 結果：`gh api "repos/hane-san/books/actions/runs?per_page=4"`（`auto-merge` と `pages build and deployment`）。落ちたら直して push し直す。
5. PR は頼まれたときだけ。

## データの約束

- 本文 `data/works/<id>/NNN.js` の `rows` は `[日本語, 英語]` か `[日本語, 英語, 1]`（1＝原文でここから段落）。形式は `docs/data-format.md`、訳し方は `docs/conversion-rules.md`（イギリス英語・太字の印なし）。
- **公開済みの作品で、文（行）を足す・削る・つなぐのは避ける。** 通し番号がずれ、読んでいる位置・しおり・メモの初登場がすべて狂う。どうしても必要なら一度にまとめる。訳文の手直しは自由。
- ページ（章ファイル）の切れ目は段落の切れ目に。手直し後は `node tools/rechunk.mjs --all` で確認。段落がとても長くてページが偏った作品は `node tools/rechunk.mjs <id> --resplit --rows N`（catalog の `sections` も直る）。
- 新作：`aozora-split.mjs` → 不要行の整理 → `fill-en.mjs --dump` → 英訳ファイル → `fill-en.mjs <id> <file>` → `notes.js` → `data/catalog.js`（`blurb`・`mood` も）→ `BOOKS_PICKS` の合うテーマにも足す → `build.mjs`。
- **著作権**：1967 年以前に亡くなった作者・訳者のものだけ（日本で保護期間が切れている）。大久保ゆう・結城浩などの現代の訳は、青空文庫にあっても不可。
- 棚（`BOOKS_SHELVES`）は `ru` → `eu` → `as` → `jp` → `long`。棚の中は作者ごと。`eu` は作者の中を発表年順、`as`・`jp` は作者を生年順・作者の中を発表年順。日本の作品には `translator` を書かない。
- おすすめの why は、どんな場面か・読みどころを具体的に、ネタバレしすぎない。

## コードの約束

- `js/reader.js` の `reader.sec` が `null` なら、画面に本文はない（読み込み中・失敗）。位置・しおり・再生はこれを見て止まる。読み込みは追い越されることがあるので、`await` のあとは世代番号を確かめてから画面と記録に触る（前の本の位置で上書きする不具合が実際にあった）。
- 記録（`localStorage` の `aozora:`）の形を変えるときは、昔の形も読めるようにする。はねさんの端末に何か月分も残っている。
- `js/text.js` は画面に触らない関数だけ。`tools/` とテストからも使う。
- 日本語と英語は同じ行送り（`--lh`）で、左右の1行目の高さをそろえている。文字色はどのテーマでも地に対して 4.5:1 以上（テストあり）。
- 新しい作者には `js/covers.js` の `AUTHOR_COLOURS` に色を足す（白い字が 4.5:1 で読める濃さ。なければ自動で選ばれる）。
