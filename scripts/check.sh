#!/usr/bin/env bash
# 検査をすべてかける（手元・Claude の Stop フック・GitHub Actions の3か所で同じもの）
#   bash scripts/check.sh           全部
#   bash scripts/check.sh --quick   画面のテスト以外（数秒）
# 途中で落ちても最後まで走り、最後に落ちた検査の名前を並べる。
cd "$(dirname "$0")/.." || exit 1
failed=()
run() {
  local name=$1 start=$SECONDS; shift
  echo "── $name"
  "$@" || failed+=("$name")
  echo "   （$((SECONDS - start))秒）"
}

if [ ! -x node_modules/.bin/eslint ]; then
  npm ci --no-audit --no-fund || { echo "検査の道具を入れられませんでした（npm ci）"; exit 1; }
fi

run "データと生成ファイル（node tools/build.mjs --check）" node tools/build.mjs --check
run "コードの間違い（npx eslint .）" npx --no-install eslint .
run "部品のテスト（tests/unit）" node --test --test-reporter=dot 'tests/unit/*.test.mjs'
[ "$1" = "--quick" ] || run "画面のテスト（tests/e2e）" node --test --test-concurrency=6 --test-reporter=spec 'tests/e2e/*.test.mjs'

echo
if [ ${#failed[@]} -gt 0 ]; then
  echo "落ちた検査："
  printf '  ✖ %s\n' "${failed[@]}"
  exit 1
fi
echo "すべて通りました"
