#!/usr/bin/env python3
"""生成 1:1 图标与 3:4 封面：复用 dist/main.js 前半段（绘制函数），追加 _work/gen_tail.js。"""
from playwright.sync_api import sync_playwright
import pathlib, base64, struct, io
from PIL import Image

root = pathlib.Path('/Users/as/WorkBuddy/2026-12-29-21-31-15/xhs')
work = root / '_work'
assets = root / 'assets'
if not assets.exists():
    assets.mkdir()

src = (root / 'dist/main.js').read_text(encoding='utf-8')
cut = src.index('/* ---------- audio ---------- */')
head = src[:cut]
tail = (work / 'gen_tail.js').read_text(encoding='utf-8')
(work / 'gen_assets.js').write_text(head + '\n' + tail, encoding='utf-8')
(work / 'gen_assets.html').write_text(
    '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>assets</title></head>'
    '<body><canvas id="game" style="display:none"></canvas>'
    '<script src="./gen_assets.js"></script></body></html>', encoding='utf-8')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless=True)
    c = b.new_context(viewport={'width': 900, 'height': 1200}, device_scale_factor=1)
    pg = c.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
    pg.goto((work / 'gen_assets.html').as_uri())
    pg.wait_for_function('window.__READY__===true', timeout=20000)
    print('page errors:', errs)
    icon_raw = base64.b64decode(pg.evaluate('window.__ICON__').split(',', 1)[1])
    cover_raw = base64.b64decode(pg.evaluate('window.__COVER__').split(',', 1)[1])
    c.close(); b.close()

# 图标：512x512 PNG
im = Image.open(io.BytesIO(icon_raw)).convert('RGB').resize((512, 512), Image.LANCZOS)
im.save(assets / 'logo.png', 'PNG', optimize=True)
# 封面：900x1200 JPEG (3:4)
im2 = Image.open(io.BytesIO(cover_raw)).convert('RGB').resize((900, 1200), Image.LANCZOS)
im2.save(assets / 'cover.jpg', 'JPEG', quality=92, optimize=True, progressive=True)

for name in ['logo.png', 'cover.jpg']:
    f = assets / name
    with Image.open(f) as i:
        w, h = i.size
    print(f, f'{w}x{h}', f'{f.stat().st_size} bytes', 'ratio=%.6f' % (w / h))
