#!/usr/bin/env python3
"""公開中の index.html から、claude.ai のサイドバーにピン留めする一覧を作る。
使い方: python3 pin.py 出力先フォルダ"""
import pathlib, re, shutil, sys
root = pathlib.Path(__file__).resolve().parent; out = pathlib.Path(sys.argv[1])
s = (root / 'index.html').read_text()
base = re.search(r'og:url" content="([^"]+)"', s)[1]
s = re.sub(r'<meta (?:property="og:|name="twitter:|name="description")[^>]*>\n?', '', s)
s = s.replace('<title>すぐ遊べるゲーム</title>', '<title>ゲーム一覧</title>\n<meta name="claude:search" content="公開中のブラウザゲームの一覧。押すとそれぞれのゲームが開く。">')
s = re.sub(r'<a href="([^"/]+/)">', rf'<a href="{base}\1" target="_blank" rel="noopener">', s)
s = s.replace('<h1>すぐ遊べるゲーム</h1>', f'<h1>ゲーム一覧</h1><p style="margin:-12px 0 24px"><a style="display:inline-block;padding:10px 0;text-decoration:underline" href="{base}" target="_blank" rel="noopener">みんなに見せる用の一覧を開く</a></p>')
(out / 'thumbs').mkdir(parents=True, exist_ok=True); (out / 'index.html').write_text(s)
for t in (root / 'thumbs').glob('*.jpg'): shutil.copy(t, out / 'thumbs')
print(s.count('<li>'), '本')
