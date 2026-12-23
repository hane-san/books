---
name: verify
description: Aozora Reader を実際のブラウザで動かして確かめる手順。画面・操作・読み上げ・オフラインに関わる変更をしたあと、「動作確認して」「スマホで見て」「スクショ見せて」と言われたとき、E2E テストを足す・直すときに使う。
---

# 動かして確かめる

変えた所に合う確かめ方を選ぶ。通ったものを、理由なくもう一度走らせない。

| 変えたもの | 確かめ方 |
|---|---|
| 本文・メモ・カタログ | `node tools/build.mjs`（警告0・エラー0）。新作は、開いて最初と最後のページを目で見る |
| 動き（js/・sw.js） | 関係するテスト1ファイル：`node --test tests/e2e/reading.test.mjs` など。最後に `bash scripts/check.sh` を1回 |
| 見た目（css/・HTML の組み立て） | 下の撮り方で iPhone・PC の実物を見る。文字色を変えたら `node --test tests/unit/colours.test.mjs` |
| 組み替え（動きは同じはず） | 変更前の版を `git worktree add <作業用の場所> HEAD` で並べ、同じページの `#page` の中身を比べる |

## 画面を撮る・触る

`tests/helpers/app.mjs` が、サーバー・端末・声の代役をまとめて用意する。使い捨ての確認も、これを使うと短い。

```js
import { launch, openApp, startServer } from '<リポジトリ>/tests/helpers/app.mjs';
const server = await startServer(), browser = await launch();
const app = await openApp(browser, server, {
  device: 'iphone',                       // iphone / pixel / desktop
  hash: '#/read/melos/002/10',            // 作品/ページ/行。空なら本棚
  storage: { settings: { theme: 'night' }, 'pos:melos': { s: '002', i: 0, f: 0, n: 60, t: Date.now() } }
});
await app.waitRows(); await app.settle();
await app.act('settings');                // data-act の名前で押す（隠れたバーは出してから押す）
await app.page.screenshot({ path: '…/shot.png' });
await app.close(); await browser.close(); await server.close();
```

## はまりやすい所

- 開いた直後の0.4秒は「いちばん上へ戻す」が働く。スクロールの前に `app.settle()`。
- 下へ読み進めるとバーが隠れる（仕様）。押す前に `app.showBars()`（`app.act` は自動）。
- 位置の保存は0.3秒まとめ。`app.stored('pos:…')` を見る前に `app.settle()`。
- 本物の声はヘッドレスでは鳴らない。鳴らした文は `app.spoken()`。音そのもの・iPhone の消音スイッチ・声の自然さは確かめられないので、はねさんに実機で聞いてもらう。
- Service Worker は既定で切ってある。オフラインを見るときだけ `serviceWorkers: 'allow'`、圏外は `server.goOffline()`。

## 公開まで

`claude/…` へ push すると、検査のあと main へ取り込まれ、数分で公開される。結果：

```bash
gh api "repos/hane-san/books/actions/runs?per_page=4" --jq '.workflow_runs[] | [.name, .head_branch, .status, .conclusion] | @tsv'
```
