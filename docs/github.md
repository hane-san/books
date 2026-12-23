# GitHub の設定と自動マージ（はねさん向け）

## しくみ

```
Claude が claude/〇〇 ブランチに push
   └─ auto-merge（Actions）
        ├─ check：データ・生成ファイルの更新忘れ・コードの間違い・部品と画面のテスト
        │         （Chrome 系と、iPhone の Safari と同じ系統の WebKit の両方で。中身は scripts/check.sh）
        └─ 通ったら main へ取り込む ──→ GitHub Pages が作り直される（数分で公開）
```

- 検査に落ちたものは main に入らない（公開中のアプリは壊れない）。
- 取り込みたくない途中経過は、コミットの件名（1行目）に `[wip]` を入れると検査だけして止まる。
- main への取り込みは1件ずつ順番に処理する。main が先に進んでいて混ぜ合わせになったときは、混ぜたものを検査し直してから入れる。

## 一度だけ確認してほしい設定（GitHub の画面で）

1. **Actions が動くこと**：リポジトリの Settings → Actions → General →
   「Actions permissions」が *Allow all actions and reusable workflows*（既定のままなら OK）。
2. **Pages の配信元**：Settings → Pages → Build and deployment が
   *Deploy from a branch*／*main*／*/(root)*（今の設定のままで OK）。
3. **main を守る設定（Branch protection / Rulesets）を付ける場合**：
   自動マージは Actions のボットが main に直接 push するので、「PR 必須」の規則を付けると止まる。
   付けるときは、ルールの例外（Bypass list）に GitHub Actions を入れるか、相談してください。

## 公開されたか確かめる

Actions タブで、`auto-merge`（取り込み）→ `pages build and deployment`（公開）の順に緑のチェックが付けば完了。
アプリは次に開いたときに新しい版を読み込み、画面下に「新しい版を取り込みました」と出たら「再読み込み」を押す（または開き直す）。
続けて何回か push したときは、途中の `pages build and deployment` が灰色の「キャンセル」になることがある。いちばん新しいものが公開されるので問題なし。

## 止めたい・戻したいとき

- **自動マージを一時停止**：Actions タブ → 左の *auto-merge* → 右上の ⋯ → *Disable workflow*（再開は *Enable workflow*）。
- **公開を1つ前に戻す**：main の該当コミットを GitHub 上で *Revert*（または Claude に「戻して」と頼む）。
- **失敗の通知**：Actions が失敗すると GitHub からメールが届く。Claude に「auto-merge が落ちた」と伝えれば直します。

## Claude への頼み方の例

- 「〇〇を直して公開まで」→ ブランチで直して push、自動マージで公開。
- 「〇〇を試しに作って、公開はまだ」→ `[wip]` 付きで push（main には入らない）。
