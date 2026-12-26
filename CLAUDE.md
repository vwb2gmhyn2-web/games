# ゲーム置き場

GitHub Pages が gh-pages ブランチを公開する。中身は main と同じで、`publish.sh` が両方に送る。持ち主の希望で、作ったゲームは最初から公開する。

- ゲームは `src/<英小文字の名前>/index.html` に1ファイルで作る。`<title>` と `<meta name="claude:search" content="説明。">` を入れる
- 作ったり直したりしたら、動作を確かめてから `./publish.sh "変更内容"` を実行する。サムネイル、一覧ページ、XのリンクまでまとめてURLに反映される
- 直下の `<名前>/index.html` と `index.html` は自動生成。手で直さず `src/` を直す
- 見た目を変えたら `node thumbs.js <名前>` で画像を撮り直す
- 結果画面のXボタンは `id="tweet"`、コピーは `id="copy"` と `data-t`。ゲームのURLは build.py が付ける
- 公開リポジトリなので、メールアドレスや鍵などの個人情報を入れない。コミットの作者にも本物のメールアドレスを使わない
- 持ち主の claude.ai サイドバーに「ゲーム一覧」アーティファクト (slug: acb37d1f-2431-4e44-87b9-e91dc3e749d9) をピン留めしてある。ゲームを追加したら `python3 pin.py <出力先>` で作り直し、同じ slug に publish_files で更新する
