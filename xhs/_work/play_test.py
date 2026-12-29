#!/usr/bin/env python3
"""《团团的小窝》小工具版交互冒烟：首页 → 开始 → 三阶段清洁 → 结算成绩卡 → 组件调用。"""
from playwright.sync_api import sync_playwright
import pathlib, json

root = pathlib.Path('/Users/as/WorkBuddy/2026-12-29-21-31-15/xhs')
dist = root / 'dist'
out = root / '_work/play'
out.mkdir(parents=True, exist_ok=True)

capsule = {'left': 285, 'top': 44, 'right': 379, 'bottom': 88, 'width': 94, 'height': 44}
init = """
window.__calls=[];
const rec=(n,a)=>{window.__calls.push({name:n,args:a});return Promise.resolve({errMsg:n+':ok',data:null})};
window.xhs={launchOptions:{miniToolEnv:{buildVersion:9562004}},miniTool:{
  getLaunchOptions:()=>Promise.resolve({miniToolEnv:{buildVersion:9562004}}),
  getWindowInfo:()=>Promise.resolve({windowWidth:393,windowHeight:852,safeArea:{top:44,bottom:34,left:0,right:393},menuButtons:{capsule:%s}}),
  getStorage:a=>rec('getStorage',a), setStorage:a=>rec('setStorage',a),
  vibrateShort:a=>rec('vibrateShort',a), setKeepScreenOn:a=>rec('setKeepScreenOn',a),
  saveImageToPhotosAlbum:a=>rec('saveImageToPhotosAlbum',a), postNote:a=>rec('postNote',a),
  rewardAuthor:a=>rec('rewardAuthor',a)
}};
""" % json.dumps(capsule)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless=True)
    c = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2)
    c.add_init_script(init)
    pg = c.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)

    pg.goto((dist / 'index.html').as_uri())
    pg.wait_for_timeout(600)
    print('boot hidden:', pg.locator('#boot').is_hidden())
    print('start visible:', pg.locator('#start').is_visible())
    pg.screenshot(path=str(out / '01-home.png'))

    pg.locator('#go').click()
    pg.wait_for_timeout(500)
    print('start hidden after go:', pg.locator('#start').is_hidden())
    pg.screenshot(path=str(out / '02-play.png'))

    box = pg.evaluate("(()=>{const r=document.getElementById('game').getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}})()")
    print('canvas box:', {k: round(v, 1) for k, v in box.items()})

    def sweep():
        rows = 18
        for r in range(rows):
            y = box['y'] + 14 + (box['h'] - 28) * r / (rows - 1)
            xs = range(10, 391, 24) if r % 2 == 0 else range(390, 9, -24)
            first = True
            for xv in xs:
                px = box['x'] + box['w'] * xv / 390.0
                if first:
                    pg.mouse.move(px, y)
                    pg.mouse.down()
                    first = False
                else:
                    pg.mouse.move(px, y)
            pg.mouse.up()

    for i in range(4):
        ph = pg.evaluate('window.phase')
        if ph >= 3:
            break
        sweep()
        pg.wait_for_timeout(350)
        print('after sweep %d -> phase=%s pct=%s' % (i, pg.evaluate('window.phase'), pg.locator('#pct').inner_text()))

    pg.wait_for_timeout(400)
    print('phase final:', pg.evaluate('window.phase'), 'auto:', pg.evaluate('window.auto'))
    pg.wait_for_timeout(2200)
    print('end visible:', pg.locator('#end').is_visible(), '| title:', pg.locator('#endTitle').inner_text())
    box = pg.evaluate("(()=>{const r=document.querySelector('#end .card').getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),h:Math.round(r.height),vh:window.innerHeight}})()")
    print('end card box:', box, '| height ratio: %.2f' % (box['h'] / box['vh']))
    print('gift exists:', pg.locator('#gift').count(), '| acc1 exists:', pg.locator('#acc1').count())
    rows = pg.evaluate("(()=>Array.from(document.querySelectorAll('#end-actions .end-row')).map(r=>Array.from(r.querySelectorAll('.end-btn')).filter(b=>b.offsetParent!==null).map(b=>({t:b.textContent, top:Math.round(b.getBoundingClientRect().top)}))))()")
    print('action rows:', rows)
    shot_len = pg.evaluate("document.getElementById('shot').src.length")
    print('shot dataUrl length:', shot_len)
    pg.screenshot(path=str(out / '03-end.png'))

    calls_before = [x['name'] for x in pg.evaluate('window.__calls')]
    print('calls so far:', sorted(set(calls_before)), '| counts:', {n: calls_before.count(n) for n in sorted(set(calls_before))})

    # 成绩卡页组件
    print('reward btn visible:', pg.locator('#act-reward').is_visible())
    pg.locator('#act-reward').click(); pg.wait_for_timeout(250)
    pg.locator('#act-follow').click(); pg.wait_for_timeout(250)
    print('toast text:', pg.locator('#platform-toast').inner_text() if pg.locator('#platform-toast').count() else '(none)')
    pg.locator('#act-save').click(); pg.wait_for_timeout(250)
    print('toast after save:', pg.locator('#platform-toast').inner_text())
    pg.locator('#act-note').click(); pg.wait_for_timeout(250)
    print('toast after note:', pg.locator('#platform-toast').inner_text())

    names = [x['name'] for x in pg.evaluate('window.__calls')]
    print('all calls:', {n: names.count(n) for n in sorted(set(names))})
    note_arg = [x['args'] for x in pg.evaluate('window.__calls') if x['name'] == 'postNote']
    print('postNote args keys:', list(note_arg[0].keys()) if note_arg else None, '| title:', note_arg[0].get('title') if note_arg else None)
    keep = [x['args'] for x in pg.evaluate('window.__calls') if x['name'] == 'setKeepScreenOn']
    print('keepScreenOn args:', keep)
    pg.screenshot(path=str(out / '04-end-actions.png'))

    # 下一关
    pg.locator('#next').click(); pg.wait_for_timeout(600)
    print('after next: room=%s phase=%s end hidden=%s' % (pg.locator('#room').inner_text(), pg.evaluate('window.phase'), pg.locator('#end').is_hidden()))
    pg.screenshot(path=str(out / '05-room2.png'))
    print('page errors:', errs)
    c.close(); b.close()
