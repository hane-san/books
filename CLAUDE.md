# Aozora Reader — 作業メモ（Claude 向け）

青空文庫の日本語（左）× イギリス英語（右）を1文ずつ並べて読む PWA。ビルド不要の素の ES modules。
公開先：https://hane-san.github.io/books/ （GitHub Pages、`main` のルートから配信）

## 更新の流れ（自動マージ）

1. `claude/` で始まるブランチで作業する（例：`claude/<topic>`）。始める前に `git fetch origin main && git merge origin/main`。
2. データかコードを変えたら必ず `node tools/build.mjs`（検査＋`data/index.generated.js`＋`sw.js` の版数）。警告 0・エラー 0 にする。
3. 画面の確認は Playwright（iPhone 13 / Pixel 7 / Desktop Chrome）。ローカルは `python3 -m http.server 8765`。
   初回ヘルプを出さないには `localStorage['aozora:settings']={"seenHelp":true,"autoOffline":false}`。
4. コミットして `claude/...` ブランチへ push → `.github/workflows/auto-merge.yml` が検査（`check.yml`）を通したうえで `main` へ取り込み、Pages が作り直される。
   - まだ公開したくない push はコミットの件名（1行目）に `[wip]` か `[no-merge]`（本文に書いても効かない）。
   - 結果は `gh api "repos/hane-san/books/actions/runs?branch=<branch>&per_page=3"`、公開は `gh api "repos/hane-san/books/actions/runs?per_page=3"` の `pages build and deployment`。
   - 検査が落ちたら直して push し直す（main は壊れない）。
5. PR は頼まれたときだけ作る。

## データの約束

- 本文：`data/works/<id>/NNN.js` の `rows` は `[日本語, 英語]` か `[日本語, 英語, 1]`（1＝原文でここから段落）。形式は `docs/data-format.md`。
- 英語はイギリス英語（綴り・語法）。`docs/conversion-rules.md` のルール。太字の印（`**`）は付けない。
- 公開済みの作品で文（行）を足す・削る・つなぐと通し番号がずれ、メモの初登場・しおりに響く。どうしても必要なら一度にまとめて。
- ページ（章ファイル）の切れ目は段落の切れ目に。新作は `aozora-split.mjs` が自動でそうする。手直し後は `node tools/rechunk.mjs --all` で確認。
- 新作の手順：`aozora-split.mjs` → 不要行の整理 → `fill-en.mjs --dump` → 英訳ファイル → `fill-en.mjs <id> <file>` → `notes.js` → `data/catalog.js`（`blurb`・`mood` も書く）→ `build.mjs`。
- 訳者の著作権が切れていること（青空文庫で公開中の訳）を確認してから入れる。日本では 1967 年以前に亡くなった訳者なら切れている（大久保ゆう・結城浩などの現代の訳は不可）。
- 棚（`data/catalog.js` の `BOOKS_SHELVES`）：`ru` ロシア短編 → `eu` ヨーロッパ短編 → `as` アジア文学（作者を生年順・作者の中を発表年順）→ `jp` 日本の短編 → `long` 長編・説話・戯曲（作品の中は発表年順）。棚の中は作者ごとの小見出し（ヨーロッパ棚は作者の中を発表年順、日本棚は作者を生年順・作者の中を発表年順）。日本の作品は `translator` なし、原作者が 1967 年以前に没していること。
- おすすめ（`BOOKS_PICKS`、本棚のいちばん上）：テーマ別に作品 id と why（どんな場面か・読みどころを具体的に、ネタバレしすぎない）。新作を入れたら合いそうなテーマに足す。
- 段落がとても長い作品（カフカなど）でページが偏ったら `node tools/rechunk.mjs <id> --resplit --rows N` で作り直す（catalog の `sections` も直る）。

## 主なファイル

- `js/reader.js` 読書画面（位置・再生・ページ移動）／`js/data.js` 読み込みと通し番号／`js/memo.js` 右から出るメモ／`js/sheets.js` 目次・設定・ヘルプ／`js/speech.js` 英国英語の音声
- `js/library.js` 本棚／`js/work.js` 作品紹介／`js/covers.js` 文庫本の表紙。新しい作者を足したら `AUTHOR_COLOURS` に色を足す（白い字が 4.5:1 で読める濃さ。なければ自動で選ばれる）
- `css/theme.css` 見た目の変数（テーマ別の色・列の比率・行送り）／`css/base.css` 共通部品／`css/library.css`／`css/reader.css`／`css/sheets.css`
- 日本語と英語は同じ行送り（`--lh`）で、1行目の高さをそろえている。文字色はどのテーマでも地に対して 4.5:1 以上に保つ
- `tools/` build・aozora-split・fill-en・paras・rechunk・lib/works.mjs
