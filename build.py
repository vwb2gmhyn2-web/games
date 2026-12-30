#!/usr/bin/env python3
"""src/<名前>/index.html を全部まとめて公開用ページにする。
使い方: python3 build.py https://ユーザー名.github.io/リポジトリ名/"""
import html, pathlib, re, shutil, sys
root = pathlib.Path(__file__).resolve().parent
base = (sys.argv[1] if len(sys.argv) > 1 else '').rstrip('/') + '/'
if not base.startswith('https://'):
    sys.exit('公開先のURLを渡してください')
found = {p.parent.name for p in (root / 'src').glob('*/index.html')}
order = [n for n in (root / 'order.txt').read_text().split() if n in found]
names = sorted(found - set(order)) + order  # 新しいゲームは自動で先頭に並ぶ
SHARE = '''<script>(()=>{const u=location.origin+location.pathname;addEventListener('click',e=>{const a=e.target.closest?.('#tweet');if(a&&a.href.includes('/intent/post')&&!a.href.includes('&url='))a.href+='&url='+encodeURIComponent(u);const c=e.target.closest?.('#copy');if(c&&c.dataset.t&&!c.dataset.t.includes(u))c.dataset.t+='\\n'+u},true)})()</script>'''
def meta(title, desc, url, img):
    e = lambda s: html.escape(s, quote=True)
    t = [('og:type', 'website'), ('og:title', title), ('og:description', desc), ('og:url', url)] + ([('og:image', img)] if img else [])
    return ''.join(f'<meta property="{k}" content="{e(v)}">\n' for k, v in t) + f'<meta name="twitter:card" content="summary_large_image">\n<meta name="description" content="{e(desc)}">\n'
cards = []
for n in names:
    s = (root / 'src' / n / 'index.html').read_text()
    title = html.unescape(re.search(r'<title>(.*?)</title>', s)[1])
    m = re.search(r'name="claude:search" content="([^"]*)"', s)
    desc = html.unescape(m[1]).split('。')[0] + '。' if m else title
    thumb = (root / 'thumbs' / f'{n}.jpg').exists()
    if '</head>' not in s or '</body>' not in s:
        sys.exit(f'{n}: </head> か </body> がない')
    s = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', s)
    i = s.index('</head>'); s = s[:i] + meta(title, desc, f'{base}{n}/', f'{base}thumbs/{n}.jpg' if thumb else '') + s[i:]
    i = s.rindex('</body>'); s = s[:i] + SHARE + s[i:]
    if (root / n).exists(): shutil.rmtree(root / n)
    shutil.copytree(root / 'src' / n, root / n)  # 何ページもあるゲームは、ほかのファイルもそのまま写す
    (root / n / 'index.html').write_text(s)
    img = f'<img src="thumbs/{n}.jpg" alt="" width="1200" height="630">' if thumb else ''
    cards.append(f'<li><a href="{n}/">{img}<h2>{html.escape(title)}</h2><p>{html.escape(desc)}</p></a></li>')
first = f'{base}thumbs/{names[0]}.jpg' if names else ''
(root / 'index.html').write_text(f'''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><title>すぐ遊べるゲーム</title><meta name="viewport" content="width=device-width,initial-scale=1">
{meta('すぐ遊べるゲーム', 'ブラウザですぐ遊べる、短いゲーム置き場。', base, first)}<link href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Zen+Kaku+Gothic+New:wght@500&display=swap" rel="stylesheet">
<style>*{{box-sizing:border-box}}body{{margin:0;background:#f3efe4;color:#1a1d3d;font:500 15px/1.6 "Zen Kaku Gothic New","Hiragino Sans",sans-serif}}main{{max-width:1000px;margin:auto;padding:36px 16px 56px}}h1,h2{{font-family:"Dela Gothic One","Hiragino Sans",sans-serif;font-weight:400;line-height:1.2;margin:0}}h1{{font-size:clamp(28px,8vw,46px);margin-bottom:24px}}ul{{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:28px 20px}}a{{color:inherit;text-decoration:none;display:block}}img{{width:100%;height:auto;display:block;border-radius:10px}}h2{{font-size:21px;margin:12px 0 4px}}p{{margin:0}}a:hover h2{{text-decoration:underline}}a:focus-visible{{outline:3px solid #1a1d3d;outline-offset:5px;border-radius:10px}}</style></head>
<body><main><h1>すぐ遊べるゲーム</h1><ul>
{chr(10).join(cards)}
</ul></main></body></html>
''')
print(len(names), '本:', ' '.join(names))
