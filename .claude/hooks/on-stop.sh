#!/usr/bin/env bash
# Claude が作業を終えようとしたときに検査をかけ、落ちていたら差し戻す（exit 2）。
# クラウドのセッションだけで動く。前回通ったときから中身が変わっていなければ飛ばす（会話だけの回を待たせない）。
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 2

memo=${TMPDIR:-/tmp}/aozora-check
mkdir -p "$memo"
state=$(git ls-files -co --exclude-standard -z | xargs -0 sha1sum 2>/dev/null | sha1sum)
[ "$state" = "$(cat "$memo/passed" 2>/dev/null)" ] && exit 0

if bash scripts/check.sh > "$memo/log" 2>&1 < /dev/null; then
  echo "$state" > "$memo/passed"
  rm -f "$memo/tries"
  exit 0
fi

# 直せずに回り続けないよう、3回差し戻したら終わらせて、はねさんに知らせる
echo try >> "$memo/tries"
if [ "$(wc -l < "$memo/tries")" -gt 3 ]; then
  rm -f "$memo/tries"
  echo '{"systemMessage": "scripts/check.sh が3回直しても通っていません。落ちた検査を確かめてください。"}'
  exit 0
fi
{
  echo "scripts/check.sh が落ちました（記録：$memo/log）。"
  grep -v "^✔" "$memo/log" | tail -n 80 | tail -c 8000
  echo "検査のほうが間違っている、または必要なものに届かないときは、検査を緩めずに、何が妨げになっているかを伝えてください。"
} >&2
exit 2
