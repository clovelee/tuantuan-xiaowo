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
    pg.goto((root/'dist/index.html').as_uri()); pg.wait_for_timeout(500)
    pg.locator('#go').click(); pg.wait_for_timeout(400)
    pg.evaluate("""(()=>{
      window.__log=[];
      const P=CanvasRenderingContext2D.prototype;
      const of=P.fill, ofr=P.fillRect, odi=P.drawImage;
      P.fill=function(){const t=this.canvas;const d=t&&t.width===750&&t.height===900;
        if(d) window.__log.push({op:'fill',style:String(this.fillStyle),tf:this.getTransform?JSON.stringify([this.getTransform().a,this.getTransform().d,this.getTransform().e,this.getTransform().f]):''});
        return of.apply(this,arguments)};
      P.fillRect=function(x,y,w,h){const t=this.canvas;if(t&&t.width===750&&t.height===900)window.__log.push({op:'fillRect',style:String(this.fillStyle),x:x,y:y,w:w,h:h});return ofr.apply(this,arguments)};
      P.drawImage=function(){const a=arguments;const t=this.canvas;if(t&&t.width===750&&t.height===900)window.__log.push({op:'drawImage',args:[a[0]&&a[0].width,a[0]&&a[0].height,a[1],a[2],a[3],a[4]],gco:this.globalCompositeOperation});return odi.apply(this,arguments)};
    })()""")
    pg.evaluate("window.shot(12)")
    pg.wait_for_timeout(200)
    log=pg.evaluate("window.__log")
    for e in log: print(e)
    c.close(); b.close()
