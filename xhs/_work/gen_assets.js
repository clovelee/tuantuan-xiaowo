/* 团团的小窝 · 小红书小工具版（Chrome 61 基线，外置经典脚本，离线运行）
 * 依赖 ./platform.js（XhsPlatform：胶囊避让、Storage、振动、常亮、赞赏、保存相册、发笔记）
 */
var W=390,H=520,CS=13,COLS=30,ROWS=40,N=COLS*ROWS,INK='#5b3550';
var ROOMS=['软软卧室','草莓厨房','泡泡浴室'],ACC=['蝴蝶结','小花环','睡帽'];
var $=id=>document.getElementById(id);
var save={done:0,acc:-1,mute:false};
var persist=function(){XhsPlatform.writeStorage('tuantuan',save);};

var cv=$('game'),g=cv.getContext('2d');
var layer=function(){var c=document.createElement('canvas');c.width=W*2;c.height=H*2;var x=c.getContext('2d');x.scale(2,2);return[c,x]};
var [cleanC,cx]=layer(),[stainC,sx]=layer(),[mudC,mx]=layer(),[foamC,fx]=layer(),[beforeC,bx]=layer();

var level=0,phase=0,tool=0,cells,count=0,items=[],fx_=[],playing=false,auto=-1,says='',sayT=0,jump=0,t0=0,down=false,last=null,seed=1,paused=false,pauseAt=0;
var rnd=function(){seed=seed*16807%2147483647;return seed/2147483647};

/* ---------- Chrome 61 兼容：roundRect 回退（原生支持则走原生，否则手动圆角路径） ---------- */
var CANVAS_RR=(function(){var c=document.createElement('canvas'),x=c.getContext('2d');return typeof x.roundRect==='function';})();
function roundRectPath(ctx,x,y,w,h,r){
  var r0=0,r1=0,r2=0,r3=0;
  if(Array.isArray(r)){r0=r[0]||0;r1=r[1]||0;r2=r[2]||0;r3=r[3]||0;}
  else{r0=r1=r2=r3=r;}
  ctx.beginPath();
  ctx.moveTo(x+r0,y);
  ctx.lineTo(x+w-r1,y);
  if(r1>0){ctx.arcTo(x+w,y,x+w,y+h,r1);}else{ctx.lineTo(x+w,y);}
  ctx.lineTo(x+w,y+h-r2);
  if(r2>0){ctx.arcTo(x+w,y+h,x,y+h,r2);}else{ctx.lineTo(x,y+h);}
  ctx.lineTo(x+r3,y+h);
  if(r3>0){ctx.arcTo(x,y+h,x,y,r3);}else{ctx.lineTo(x,y);}
  ctx.lineTo(x,y+r0);
  if(r0>0){ctx.arcTo(x,y,x+w,y,r0);}else{ctx.lineTo(x+w,y);}
  ctx.closePath();
}
function rr(ctx,x,y,w,h,r,fill,line){
  ctx.beginPath();
  if(CANVAS_RR){var proto=CanvasRenderingContext2D.prototype.roundRect;proto.call(ctx,x,y,w,h,r);}
  else{roundRectPath(ctx,x,y,w,h,r);}
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(line){ctx.strokeStyle=INK;ctx.lineWidth=line;ctx.stroke()}
}
function el(ctx,x,y,a,b,fill,line,rot){
  ctx.beginPath();ctx.ellipse(x,y,a,b,rot||0,0,7);
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(line){ctx.strokeStyle=INK;ctx.lineWidth=line;ctx.stroke()}
}
function heart(ctx,x,y,s,fill){
  ctx.beginPath();ctx.moveTo(x,y+s);
  ctx.bezierCurveTo(x-s*1.8,y-s*.3,x-s*.5,y-s*1.4,x,y-s*.3);
  ctx.bezierCurveTo(x+s*.5,y-s*1.4,x+s*1.8,y-s*.3,x,y+s);
  ctx.fillStyle=fill;ctx.fill()
}
function star(ctx,x,y,r,fill){
  ctx.beginPath();
  for(var i=0;i<8;i++){var a=i*Math.PI/4,d=i%2?r*.3:r;ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}
  ctx.closePath();ctx.fillStyle=fill;ctx.fill()
}

/* ---------- rooms ---------- */
function win(ctx,x,y){
  roundRectPath(ctx,x,y,110,105,[55,55,8,8]);ctx.fillStyle='#bfe9ff';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.stroke();
  el(ctx,x+75,y+34,13,13,'#ffe07a',0);el(ctx,x+32,y+72,22,10,'#fff',0);el(ctx,x+48,y+66,15,12,'#fff',0);
  ctx.beginPath();ctx.moveTo(x+55,y);ctx.lineTo(x+55,y+105);ctx.moveTo(x,y+58);ctx.lineTo(x+110,y+58);ctx.stroke();
  rr(ctx,x-8,y+103,126,11,5,'#fff')
}
function drawRoom(ctx,l){
  ctx.clearRect(0,0,W,H);
  var wall=['#ffe4ee','#fff0d9','#dff4f6'][l],floor=['#f4cfa5','#ffd9dc','#cfe6fb'][l];
  ctx.fillStyle=wall;ctx.fillRect(0,0,W,330);
  if(l==0){for(var y=20;y<320;y+=44)for(var x=(y/44%2)*22+14;x<W;x+=44)heart(ctx,x,y,5,'#ffc6da')}
  else if(l==1){ctx.strokeStyle='#fbdfb6';ctx.lineWidth=2;for(var x=0;x<W;x+=39){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,330);ctx.stroke()}}
  else{ctx.strokeStyle='#fff';ctx.lineWidth=4;for(var x=0;x<=W;x+=39){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,330);ctx.stroke()}for(var y=0;y<330;y+=39){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}}
  ctx.fillStyle=floor;ctx.fillRect(0,330,W,H-330);
  ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=3;
  for(var y=360;y<H;y+=38){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
  if(l)for(var x=20;x<W;x+=52){ctx.beginPath();ctx.moveTo(x,330);ctx.lineTo(x,H);ctx.stroke()}
  ctx.fillStyle=INK;ctx.fillRect(0,328,W,4);
  if(l==0){
    win(ctx,36,62);
    for(var f=0;f<2;f++){var x=f?146:20;rr(ctx,x,52,26,135,[6,6,18,18],f?'#ff8fb1':'#ff8fb1');rr(ctx,x-2,130,30,10,5,'#ffd978')}
    rr(ctx,214,112,150,11,5,'#d89a75');rr(ctx,226,80,18,32,3,'#8fd9c4');rr(ctx,246,70,18,42,3,'#c9b6f2');rr(ctx,268,88,30,24,8,'#ffd978');el(ctx,335,95,17,17,'#fff');heart(ctx,335,95,7,'#ff8fb1');
    rr(ctx,196,216,30,150,14,'#d89a75');rr(ctx,208,286,166,88,22,'#fff');rr(ctx,208,314,166,74,18,'#c9b6f2');rr(ctx,226,268,66,36,17,'#fff');
    for(var x=232;x<370;x+=36)heart(ctx,x,350,7,'#fff');rr(ctx,212,384,14,20,4,'#d89a75');rr(ctx,356,384,14,20,4,'#d89a75');
    el(ctx,168,452,132,44,'#ffb7cc');el(ctx,168,452,102,31,'#fff0f5');el(ctx,168,452,70,19,'#ffd978');
    rr(ctx,30,262,76,100,12,'#fff');rr(ctx,38,272,60,36,8,'#ffe4ee');rr(ctx,38,316,60,36,8,'#ffe4ee');el(ctx,68,290,4,4,INK,0);el(ctx,68,334,4,4,INK,0);
    el(ctx,68,228,30,20,'#ffd978');rr(ctx,62,246,12,18,3,'#d89a75');
  }else if(l==1){
    win(ctx,140,40);
    rr(ctx,14,60,96,90,12,'#ffb7cc');rr(ctx,22,68,38,74,8,'#fff0f5');rr(ctx,64,68,38,74,8,'#fff0f5');
    rr(ctx,14,252,250,140,12,'#8fd9c4');for(var fi=0;fi<3;fi++){var x=[24,104,184][fi];rr(ctx,x,294,70,88,10,'#baeadc');el(ctx,x+35,308,12,4,'#fff')}
    rr(ctx,8,240,262,26,10,'#fff');
    rr(ctx,40,194,82,48,[8,8,22,22],'#ff8fb1');rr(ctx,34,186,94,13,6,'#ffd0de');el(ctx,81,183,8,6,'#ffd978');heart(ctx,81,216,9,'#fff');
    rr(ctx,160,212,30,30,8,'#c9b6f2');rr(ctx,200,200,26,42,8,'#ffd978');el(ctx,245,232,20,9,'#fff');heart(ctx,245,220,11,'#ff6b81');
    rr(ctx,284,150,92,252,22,'#fff');ctx.beginPath();ctx.moveTo(284,240);ctx.lineTo(376,240);ctx.stroke();rr(ctx,294,180,8,42,4,'#c9b6f2');rr(ctx,294,258,8,52,4,'#c9b6f2');heart(ctx,344,206,11,'#ff8fb1');
    el(ctx,190,462,100,30,'#fff');el(ctx,190,462,76,20,'#ffd978');
  }else{
    el(ctx,96,140,56,70,'#e9fbff',9);ctx.save();el(ctx,96,140,61,75,null,2.5);ctx.restore();ctx.strokeStyle='#fff';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(70,130);ctx.lineTo(98,96);ctx.stroke();
    rr(ctx,40,240,112,22,9,'#fff');rr(ctx,80,262,32,100,8,'#fff');rr(ctx,70,222,18,18,5,'#ff8fb1');rr(ctx,106,214,14,26,5,'#c9b6f2');
    rr(ctx,236,70,124,11,5,'#fff');rr(ctx,248,81,42,84,[4,4,12,12],'#ffd978');rr(ctx,304,81,42,66,[4,4,12,12],'#ff8fb1');
    for(var fi=0;fi<5;fi++){var p=[[205,268,20],[238,252,25],[276,266,21],[312,250,26],[346,268,22]][fi];el(ctx,p[0],p[1],p[2],p[2],'#fff')}
    rr(ctx,176,272,204,108,[16,16,56,56],'#ffb7cc');rr(ctx,168,264,218,22,11,'#fff');rr(ctx,196,378,20,22,8,'#ffd978');rr(ctx,338,378,20,22,8,'#ffd978');
    el(ctx,234,246,21,17,'#ffd23f');el(ctx,248,229,13,13,'#ffd23f');el(ctx,263,232,8,4,'#ff9e45');el(ctx,251,226,2.5,2.5,INK,0);
    rr(ctx,120,436,150,56,22,'#c9b6f2');for(var x=145;x<260;x+=34)heart(ctx,x,464,8,'#fff');
  }
}

/* ---------- dirt ---------- */
function blob(ctx,x,y,r,fill){
  ctx.beginPath();
  for(var i=0;i<=11;i++){var a=i/11*6.283,d=r*(.65+rnd()*.6);ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d*.75)}
  ctx.closePath();ctx.fillStyle=fill;ctx.fill()
}
function makeDirt(){
  seed=4221+level*997;
  for(var ci=0;ci<3;ci++){[sx,mx,fx][ci].clearRect(0,0,W,H);}
  sx.fillStyle='rgba(122,92,70,.34)';sx.fillRect(0,0,W,H);
  for(var i=0;i<75;i++)blob(sx,rnd()*W,rnd()*H,10+rnd()*30,'rgba('+(96+rnd()*40|0)+','+(72+rnd()*30|0)+',52,'+(.2+rnd()*.3)+')');
  for(var i=0;i<46;i++){var x=(i%6)*68+rnd()*50,y=(i/6|0)*66+rnd()*40,r=16+rnd()*24;blob(mx,x,y,r,['#8a5a3b','#a8744c','#6f4a35'][i%3]);for(var k=0;k<4;k++)el(mx,x+(rnd()-.5)*r*1.6,y+(rnd()-.5)*r,2+rnd()*4,2+rnd()*3,'#c39267',0)}
  for(var di=0;di<2;di++){var d=di?-1:1,x=d?W:0;mx.strokeStyle='rgba(255,255,255,.85)';mx.lineWidth=1.5;for(var i=0;i<=4;i++){mx.beginPath();mx.moveTo(x,0);mx.lineTo(x+d*Math.cos(i*.39)*85,Math.sin(i*.39)*85);mx.stroke()}for(var r=25;r<85;r+=20){mx.beginPath();mx.arc(x,0,r,d>0?0:1.57,d>0?1.57:3.14);mx.stroke()}}
  items=[];for(var i=0;i<30;i++)items.push({x:24+rnd()*(W-48),y:i<8?60+rnd()*250:300+rnd()*200,k:i%3,a:rnd()*6,on:true});
}
function drawItem(ctx,it){
  ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.a);
  if(it.k==0){el(ctx,0,0,15,8,'#8dbb5a',2);ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(11,0);ctx.stroke()}
  else if(it.k==1){ctx.beginPath();for(var i=0;i<8;i++){var d=i%2?9:13;ctx.lineTo(Math.cos(i*.785)*d,Math.sin(i*.785)*d)}ctx.closePath();ctx.fillStyle='#efe6da';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(-5,-3);ctx.lineTo(2,2);ctx.lineTo(6,-4);ctx.stroke()}
  else{for(var i=0;i<9;i++)el(ctx,Math.cos(i)*8,Math.sin(i*2)*6,7,7,'#b9adb5',0);el(ctx,-4,-1,2,2.5,INK,0);el(ctx,4,-1,2,2.5,INK,0)}
  ctx.restore();
}
function bubble(ctx,x,y,r){
  el(ctx,x,y,r,r,'rgba(255,255,255,.93)',0);ctx.strokeStyle='rgba(120,170,220,.55)';ctx.lineWidth=1.2;ctx.stroke();el(ctx,x-r*.3,y-r*.35,r*.25,r*.18,'#d5f0ff',0)
}

/* ---------- pet ---------- */
function drawPet(ctx,x,y,s,mood,dirt,acc,t){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  var br=1+Math.sin(t/380)*.025;
  el(ctx,0,40,40,8,'rgba(91,53,80,.18)',0);ctx.scale(1/br,br);
  el(ctx,36,18,13,13,'#fff6ea',3);
  for(var dsi=0;dsi<2;dsi++){var d=dsi?-1:1;el(ctx,d*27,-27,11,19,'#fff6ea',3,d*.7);el(ctx,d*28,-29,5,11,'#ffc1d3',0,d*.7)}
  el(ctx,0,4,43,37,'#fff6ea',3);
  el(ctx,-17,39,11,7,'#fff6ea',3);el(ctx,17,39,11,7,'#fff6ea',3);
  ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.lineCap='round';
  var blink=t%3200<130;
  for(var dsi=0;dsi<2;dsi++){var d=dsi?-1:1,ex=d*16;
    if(mood==2){ctx.beginPath();ctx.arc(ex,2,7,3.35,6.07);ctx.stroke()}
    else if(blink){ctx.beginPath();ctx.moveTo(ex-6,0);ctx.lineTo(ex+6,0);ctx.stroke()}
    else{el(ctx,ex,0,6.5,8,INK,0);el(ctx,ex+2,-3,2.5,2.8,'#fff',0);el(ctx,ex-2,3,1.2,1.2,'#fff',0)}
    el(ctx,d*27,13,8,5,'rgba(255,135,170,.6)',0)}
  ctx.beginPath();
  if(mood==0)ctx.arc(0,20,5,3.6,5.8);
  else if(mood==1){ctx.arc(-4,11,4,0,3.14);ctx.moveTo(8,11);ctx.arc(4,11,4,0,3.14)}
  else{ctx.moveTo(-8,10);ctx.quadraticCurveTo(0,26,8,10);ctx.closePath();ctx.fillStyle='#ff7f9f';ctx.fill()}
  ctx.stroke();
  if(dirt>0){ctx.globalAlpha=Math.min(1,dirt);var sp=[[-27,-10,8],[20,24,10],[9,-22,6],[-14,28,6]];for(var si=0;si<sp.length;si++){var p=sp[si];el(ctx,p[0],p[1],p[2],p[2]*.7,'#9a6a48',0,.5)}ctx.globalAlpha=1}
  if(acc==0){for(var dsi=0;dsi<2;dsi++){var d=dsi?-1:1;el(ctx,d*12,-36,13,9,'#ff6f9c',2.5,d*.35)}el(ctx,0,-35,6,6,'#ffd978',2.5)}
  else if(acc==1){[-26,-13,0,13,26].forEach(function(a,i){var b=-28-9*(1-(a/28)**2);for(var k=0;k<5;k++)el(ctx,a+Math.cos(k*1.256)*5,b+Math.sin(k*1.256)*5,4.5,4.5,['#ff9dbb','#fff','#c9b6f2'][i%3],1);el(ctx,a,b,3,3,'#ffd23f',0)})}
  else if(acc==2){ctx.beginPath();ctx.moveTo(-28,-25);ctx.quadraticCurveTo(-2,-70,40,-44);ctx.quadraticCurveTo(22,-44,26,-25);ctx.quadraticCurveTo(0,-36,-28,-25);ctx.fillStyle='#c9b6f2';ctx.fill();ctx.stroke();el(ctx,42,-42,7,7,'#fff',2.5);star(ctx,-2,-42,7,'#ffd978')}
  else{ctx.beginPath();ctx.moveTo(0,-32);ctx.quadraticCurveTo(-1,-42,3,-47);ctx.stroke();el(ctx,11,-49,10,6,'#8fd9c4',2.5,-.4)}
  ctx.restore();
}


/* 素材生成（图标 1:1 / 封面 3:4）——复用 main.js 头部同源的绘制函数 drawPet / drawRoom / el / rr / star / heart / bubble */
(function () {
  'use strict';
  var FONT = '"PingFang SC","Hiragino Sans GB","Heiti SC",sans-serif';
  function bg(x, w, h) {
    var g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffe3ee'); g.addColorStop(.55, '#f4ecff'); g.addColorStop(1, '#e6f7f1');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  function heartWall(x, w, h, gap, r, step) {
    for (var y = gap; y < h; y += step) {
      for (var i = ((y / step) | 0) % 2 ? step / 2 : 0; i < w; i += step) heart(x, i + 10, y, r, 'rgba(255,196,216,.5)');
    }
  }
  function text(x, s, cx, cy, size, weight, fill, edge, edgeW) {
    x.font = weight + ' ' + size + 'px ' + FONT;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (edge) { x.lineJoin = 'round'; x.lineWidth = edgeW || size * .16; x.strokeStyle = edge; x.strokeText(s, cx, cy); }
    x.fillStyle = fill; x.fillText(s, cx, cy);
  }
  function chip(x, label, cx, cy, size, bgc) {
    x.font = '700 ' + size + 'px ' + FONT;
    var w = x.measureText(label).width + size * 1.5, h = size * 2.05, r = h / 2;
    rr(x, cx - w / 2, cy - h / 2 + 4, w, h, r, 'rgba(91,53,80,.22)', 0);
    rr(x, cx - w / 2, cy - h / 2, w, h, r, bgc, Math.max(3, size * .1));
    text(x, label, cx, cy + 1, size, '700', '#5b3550');
    return w;
  }

  function makeIcon() {
    var c = document.createElement('canvas'); c.width = 512; c.height = 512;
    var x = c.getContext('2d');
    bg(x, 512, 512);
    heartWall(x, 512, 400, 34, 9, 60);
    // 地面
    x.fillStyle = 'rgba(244,207,165,.55)'; x.fillRect(0, 388, 512, 124);
    el(x, 256, 470, 196, 46, '#ffb7cc', 0); el(x, 256, 470, 154, 32, '#fff0f5', 0); el(x, 256, 470, 104, 19, '#ffd978', 0);
    // 泡泡
    bubble(x, 78, 96, 30); bubble(x, 124, 146, 12); bubble(x, 446, 112, 20); bubble(x, 420, 172, 10);
    // 团团（开心 + 蝴蝶结）
    drawPet(x, 256, 288, 4.0, 2, 0, 0, 520);
    // 星星与爱心
    star(x, 112, 300, 18, '#ffc93f'); star(x, 430, 330, 13, '#ffc93f'); star(x, 388, 60, 14, '#fff');
    heart(x, 92, 186, 11, '#ff7fa8'); heart(x, 452, 424, 8, '#fff');
    return c.toDataURL('image/png');
  }

  function makeCover() {
    var c = document.createElement('canvas'); c.width = 900; c.height = 1200;
    var x = c.getContext('2d');
    bg(x, 900, 1200);
    heartWall(x, 900, 1000, 40, 12, 76);
    // 主卡片
    rr(x, 46, 56, 808, 1088, 76, 'rgba(91,53,80,.16)', 0);
    rr(x, 46, 46, 808, 1088, 76, '#fff7ef', 7);
    // 标题
    text(x, '团团的小窝', 450, 190, 118, '900', '#5b3550', '#fff', 14);
    // 副标题小胶囊
    var sub = '帮圆滚滚小宠物打扫小窝';
    x.font = '700 34px ' + FONT;
    var sw = x.measureText(sub).width + 64;
    rr(x, 450 - sw / 2, 276, sw, 62, 31, '#ffe3ee', 4);
    text(x, sub, 450, 308, 34, '700', '#5b3550');
    // 地毯
    el(x, 450, 922, 300, 60, '#ffb7cc', 0); el(x, 450, 922, 232, 41, '#fff0f5', 0); el(x, 450, 922, 156, 25, '#ffd978', 0);
    // 泡泡与亮片
    bubble(x, 150, 470, 40); bubble(x, 214, 540, 16); bubble(x, 762, 500, 26); bubble(x, 722, 580, 12);
    bubble(x, 118, 700, 18); bubble(x, 790, 760, 34);
    // 团团
    drawPet(x, 450, 688, 5.5, 2, 0, 0, 520);
    star(x, 168, 790, 24, '#ffc93f'); star(x, 742, 690, 18, '#ffc93f'); star(x, 706, 860, 12, '#fff');
    heart(x, 190, 610, 15, '#ff7fa8'); heart(x, 752, 410, 13, '#fff');
    // 三步胶囊
    var labels = [['扫一扫', '#ffd978'], ['打泡泡', '#ff8fb1'], ['冲干净', '#8fd9c4']];
    var cx = [190, 450, 710];
    for (var i = 0; i < 3; i++) {
      chip(x, labels[i][0], cx[i], 1062, 38, labels[i][1]);
      if (i < 2) text(x, '→', (cx[i] + cx[i + 1]) / 2, 1062, 38, '700', '#5b3550');
    }
    return c.toDataURL('image/jpeg', 0.93);
  }

  window.__ICON__ = makeIcon();
  window.__COVER__ = makeCover();
  window.__READY__ = true;
})();
