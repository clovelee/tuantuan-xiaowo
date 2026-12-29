from playwright.sync_api import sync_playwright
import pathlib, json, base64
root=pathlib.Path('/Users/as/WorkBuddy/2026-12-29-21-31-15/xhs')
init="""
window.__calls=[];
const rec=(n,a)=>{window.__calls.push({name:n,args:a});return Promise.resolve({errMsg:n+':ok',data:null})};
window.xhs={launchOptions:{miniToolEnv:{buildVersion:9562004}},miniTool:{
  getLaunchOptions:()=>Promise.resolve({miniToolEnv:{buildVersion:9562004}}),
  getWindowInfo:()=>Promise.resolve({windowWidth:393,windowHeight:852,safeArea:{top:44,bottom:34,left:0,right:393},menuButtons:{capsule:{left:285,top:44,right:379,bottom:88,width:94,height:44}}}),
  getStorage:a=>rec('getStorage',a), setStorage:a=>rec('setStorage',a),
  vibrateShort:a=>rec('vibrateShort',a), setKeepScreenOn:a=>rec('setKeepScreenOn',a),
  saveImageToPhotosAlbum:a=>rec('saveImageToPhotosAlbum',a), postNote:a=>rec('postNote',a),
  rewardAuthor:a=>rec('rewardAuthor',a)
}};
"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless=True)
    c=b.new_context(viewport={'width':393,'height':852},device_scale_factor=2)
    c.add_init_script(init); pg=c.new_page()
    pg.goto((root/'dist/index.html').as_uri()); pg.wait_for_timeout(500)
    pg.locator('#go').click(); pg.wait_for_timeout(400)
    # 直接调用 shot(12) 检查成绩卡画布
    info=pg.evaluate("""(()=>{
      const out={};
      const canv=document.getElementById('shot');
      out.srcLen=canv.src.length;
      // 采样成绩卡图片像素
      const probe=document.createElement('canvas');probe.width=750;probe.height=900;
      const px=probe.getContext('2d');px.drawImage(canv,0,0);
      const sample=(x,y)=>{const d=px.getImageData(x,y,1,1).data;return [d[0],d[1],d[2],d[3]].join(',')};
      out.cardSamples={wall: sample(120,300), floor: sample(120,500), right: sample(500,300)};
      // 直接看 layer 尺寸
      return out;
    })()""")
    print(json.dumps(info,ensure_ascii=False))
    # 检查 beforeC / cleanC 是否在 window 上
    print(pg.evaluate("(()=>{try{return {W:window.W,H:window.H,beforeW:window.beforeC&&beforeC.width,beforeH:window.beforeC&&beforeC.height, cleanW:window.cleanC&&cleanC.width}}catch(e){return String(e)}})()"))
    print(pg.evaluate("""(()=>{
      const f=(cv)=>{try{const d=cv.getContext('2d').getImageData(0,0,4,4).data;return [d[0],d[1],d[2],d[3]].join(',')}catch(e){return 'ERR:'+e}};
      return {before:f(window.beforeC), clean:f(window.cleanC), stain:f(window.stainC)};
    })()"""))
    pg.evaluate("window.shot(12)"); pg.wait_for_timeout(300)
    raw=pg.evaluate("document.getElementById('shot').src")
    (root/'_work/play/shot-debug.png').write_bytes(base64.b64decode(raw.split(',',1)[1]))
    print('saved shot-debug.png', len(raw))
    c.close(); b.close()
