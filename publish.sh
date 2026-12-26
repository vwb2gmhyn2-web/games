#!/usr/bin/env bash
# ゲームを全部まとめて公開する。 ./publish.sh "変更内容"
set -euo pipefail
cd "$(dirname "$0")"
[ "$(git branch --show-current)" = main ] || { echo "main ブランチで実行してください"; exit 1; }
slug=$(git remote get-url origin | sed -E 's#\.git$##; s#/$##; s#^.*[/:]([^/:]+/[^/]+)$#\1#')
owner=$(echo "${slug%%/*}" | tr 'A-Z' 'a-z'); repo=${slug#*/}
url="https://$owner.github.io/$repo/"; [ "${repo,,}" = "$owner.github.io" ] && url="https://$owner.github.io/"
node thumbs.js
python3 build.py "$url"
git add -A
git diff --cached --quiet || git commit -q -m "${1:-ゲームを更新}"
git push -u origin main
git push origin main:gh-pages  # GitHub Pages は gh-pages を公開する
echo "公開先: $url (反映まで1〜2分)"
