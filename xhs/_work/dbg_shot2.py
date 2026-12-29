from playwright.sync_api import sync_playwright
import pathlib, json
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
    pg.on('console', lambda m: print('CONSOLE', m.type, m.text))
    pg.goto((root/'dist/index.html').as_uri()); pg.wait_for_timeout(500)
    pg.locator('#go').click(); pg.wait_for_timeout(400)
    r=pg.evaluate("""(()=>{
      const s=document.createElement('canvas');s.width=750;s.height=900;const x=s.getContext('2d');
      x.fillStyle='#fff0f5';x.fillRect(0,0,750,900);
      // 单步：画 beforeC 到 (30,165,335,447)
      x.drawImage(beforeC,30,165,335,447);
      const g=(cx,x0,y0)=>{const d=cx.getImageData(x0,y0,1,1).data;return [d[0],d[1],d[2],d[3]].join(',')};
      const out={direct:g(x,100,300)};
      // 第二：走 rr+clip 路径
      const s2=document.createElement('canvas');s2.width=750;s2.height=900;const x2=s2.getContext('2d');
      x2.fillStyle='#fff0f5';x2.fillRect(0,0,750,900);
      x2.save();x2.beginPath();rr(x2,385,165,335,447,24);x2.clip();x2.drawImage(cleanC,385,165,335,447);x2.restore();
      out.clipPath=g(x2,450,300);
      out.clipCanvasIsSame=String(cleanC===window.cleanC);
      out.canvasRR=String(CANVAS_RR);
      return out;
    })()""")
    print(json.dumps(r,ensure_ascii=False))
    c.close(); b.close()
