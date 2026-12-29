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

/* ---------- audio ---------- */
var ac,noise,lastS=0;
function initAudio(){try{if(!ac){ac=(window.AudioContext||window.webkitAudioContext)?new (window.AudioContext||window.webkitAudioContext)():null;if(ac){noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);var d=noise.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1}ac.resume()}}catch(e){}}
function tone(f,f2,dur,vol,delay,type){
  if(!ac||save.mute)return;
  var t=ac.currentTime+(delay||0),o=ac.createOscillator(),v=ac.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(v).connect(ac.destination);o.start(t);o.stop(t+dur)
}
function hiss(f,q,dur,vol){
  if(!ac||save.mute)return;
  var t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();
  s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;
  v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(vol,t+.02);v.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(b).connect(v).connect(ac.destination);s.start(t,Math.random()*.5,dur)
}
function sfx(k){
  var n=performance.now();
  if(n-lastS<85)return;
  lastS=n;
  if(k==0){hiss(1400+Math.random()*900,1.2,.13,.3)}
  else if(k==1){var f=380+Math.random()*500;tone(f,f*2,.09,.16);hiss(5000,2,.08,.05)}
  else{hiss(3200+Math.random()*1200,.6,.22,.24);if(Math.random()<.3)tone(1800,900,.07,.05)}
}
var chime=function(){[784,988,1175,1568].forEach(function(f,i){tone(f,f,.35,.14,i*.09,'triangle')})};

/* ---------- play ---------- */
function say(s,ms){says=s;sayT=performance.now()+(ms||2200)}
function hud(){
  var p=Math.floor(Math.min(1,(phase+(phase<3?count/N:0))/3)*100);
  $('fill').style.width=p+'%';$('pct').textContent=p+'%';
  var tools=document.querySelectorAll('.tool');
  for(var i=0;i<tools.length;i++){var b=tools[i];
    b.setAttribute('aria-pressed',i==tool);
    b.classList.toggle('locked',i>phase);
    b.classList.toggle('done',i<phase)}
}
function load(l){
  level=l;phase=0;tool=0;count=0;auto=-1;cells=new Uint8Array(N);fx_=[];down=false;
  drawRoom(cx,l);makeDirt();
  bx.clearRect(0,0,W,H);
  for(var ci=0;ci<3;ci++){bx.drawImage([cleanC,stainC,mudC][ci],0,0,W,H)}
  for(var ii=0;ii<items.length;ii++)drawItem(bx,items[ii]);
  $('room').textContent=ROOMS[l];t0=performance.now();playing=true;hud();say('先用小扫帚扫掉泥巴吧～',3000);
  XhsPlatform.keepScreenOn(true);
}
function touchCell(i){
  if(cells[i]>phase)return false;
  cells[i]=phase+1;count++;
  var x=(i%COLS)*CS+CS/2,y=(i/COLS|0)*CS+CS/2;
  if(phase==0){
    mx.save();mx.globalCompositeOperation='destination-out';el(mx,x,y,CS*.9,CS*.9,'#000',0);mx.restore();
    if(Math.random()<.08)fx_.push({x:x,y:y,vx:(Math.random()-.5)*5,vy:-2-Math.random()*3,g:.25,r:3+Math.random()*3,k:'mud',life:1})
  }else if(phase==1){
    bubble(fx,x+(Math.random()-.5)*9,y+(Math.random()-.5)*9,8+Math.random()*5);
    if(Math.random()<.5)bubble(fx,x+(Math.random()-.5)*14,y+(Math.random()-.5)*14,3+Math.random()*4)
  }else{
    for(var ci=0;ci<3;ci++){var c=[fx,sx,mx][ci];c.save();c.globalCompositeOperation='destination-out';el(c,x,y,CS*1.05,CS*1.05,'#000',0);c.restore()}
    if(Math.random()<.04)fx_.push({x:x,y:y,vx:0,vy:-.4,g:0,r:4+Math.random()*7,k:'star',life:1})
  }
  return true;
}
function clean(x,y,r){
  if(!playing||phase>2||auto>=0||tool!=phase)return;
  var hit=0;
  for(var j=Math.max(0,(y-r)/CS|0);j<=Math.min(ROWS-1,(y+r)/CS|0);j++)
    for(var i=Math.max(0,(x-r)/CS|0);i<=Math.min(COLS-1,(x+r)/CS|0);i++)
      if(Math.hypot(i*CS+CS/2-x,j*CS+CS/2-y)<=r&&touchCell(j*COLS+i))hit++;
  if(phase==0)for(var iti=0;iti<items.length;iti++){var it=items[iti];
    if(it.on&&Math.hypot(it.x-x,it.y-y)<r+6){it.on=false;fx_.push({x:it.x,y:it.y,vx:(it.x-x)/7,vy:-6,g:.35,it:it,life:1.4,k:'item'});tone(500,1100,.12,.1)}}
  if(tool==2)for(var kk=0;kk<3;kk++)fx_.push({x:x+(Math.random()-.5)*r,y:y-20,vx:(Math.random()-.5)*2,vy:3+Math.random()*3,g:.2,r:2.5,k:'drop',life:.5});
  if(hit||tool==2)sfx(tool);
  if(count>=N*.9)auto=0;
  hud();
}
function stepAuto(){
  for(var kk=0;kk<2;kk++,auto++){if(auto>=ROWS)break;for(var i=0;i<COLS;i++)touchCell(auto*COLS+i)}
  sfx(phase);
  if(auto<ROWS){hud();return}
  for(var i=0;i<items.length;i++)items[i].on=false;
  if(phase==0)mx.clearRect(0,0,W,H);
  if(phase==2){fx.clearRect(0,0,W,H);mx.clearRect(0,0,W,H)}
  auto=-1;count=0;phase++;tool=Math.min(phase,2);jump=performance.now();chime();
  if(phase==1)say('泥巴不见啦！换泡泡海绵～',2800);
  else if(phase==2)say('好多泡泡！快冲干净～',2800);
  else finish();
  cells.fill(phase);hud();
  XhsPlatform.buzz(20);
}
function finish(){
  playing=false;down=false;say('哇——家里香香的！',9999);
  XhsPlatform.keepScreenOn(false);
  XhsPlatform.buzz(80);
  for(var i=0;i<46;i++)fx_.push({x:Math.random()*W,y:Math.random()*H,vx:0,vy:-.6,g:0,r:5+Math.random()*10,k:i%3?'star':'heart',life:1+Math.random()});
  var secs=Math.round((performance.now()-t0)/1000),lv=level;
  var fresh=save.done<=lv;save.done=Math.max(save.done,lv+1);if(fresh)save.acc=lv;persist();
  setTimeout(function(){
    if(level!=lv||phase!=3)return;
    $('endTitle').textContent=ROOMS[lv]+' 变香香啦';
    $('next').textContent=lv<2?'下一个房间':'回到首页';
    shot(secs);$('end').hidden=false;
  },1700);
}
var lastSecs=0;
function shot(secs){lastSecs=secs;
  var c=document.createElement('canvas');c.width=750;c.height=800;var x=c.getContext('2d');
  x.fillStyle='#fff0f5';x.fillRect(0,0,750,800);x.textAlign='center';x.fillStyle=INK;
  x.font='bold 50px sans-serif';x.fillText('团团的'+ROOMS[level],375,72);
  x.font='30px sans-serif';x.fillText('打扫用时 '+secs+' 秒 · 清洁度 100%',375,124);
  [[beforeC,48,'打扫前'],[cleanC,387,'打扫后']].forEach(function(pair){
    var im=pair[0],px=pair[1],label=pair[2],pw=315,ph=418,py=152;
    x.save();x.beginPath();rr(x,px,py,pw,ph,24);x.clip();x.drawImage(im,px,py,pw,ph);x.restore();
    rr(x,px,py,pw,ph,24,null,5);
    rr(x,px+90,py+ph-40,135,46,23,'#ffd978',4);
    x.fillStyle=INK;x.font='bold 28px sans-serif';x.fillText(label,px+pw/2,py+ph-6)
  });
  drawPet(x,375,700,1.55,2,0,save.acc,500);
  var stars=[[105,660,22],[648,632,26],[612,730,16],[150,740,15]];for(var si=0;si<stars.length;si++){var p=stars[si];star(x,p[0],p[1],p[2],'#ffc23f')}
  $('shot').src=c.toDataURL('image/png');
}
function accUI(){
  var box=$('acc0');box.textContent='';
  if(!save.done)return;
  for(var i=0;i<ACC.length;i++){var b=document.createElement('button');b.className='chip';b.textContent=i<save.done?ACC[i]:'？？？';b.disabled=i>=save.done;b.setAttribute('aria-pressed',save.acc==i);
    b.addEventListener('click',(function(i){return function(){save.acc=save.acc==i?-1:i;persist();accUI()}})(i),false);
    box.appendChild(b)}
}
var pick=Math.min(save.done,2);
function roomUI(){
  var box=$('rooms');box.textContent='';
  for(var i=0;i<ROOMS.length;i++){var b=document.createElement('button');b.className='chip';b.textContent=ROOMS[i];b.disabled=i>save.done;b.setAttribute('aria-pressed',i==pick);
    b.addEventListener('click',(function(i){return function(){pick=i;roomUI();preview()}})(i),false);
    box.appendChild(b)}
}
function preview(){drawRoom(cx,pick);if(!playing){level=pick;makeDirt()}}
function home(){
  playing=false;phase=0;count=0;tool=0;auto=-1;fx_=[];says='';
  XhsPlatform.keepScreenOn(false);
  $('end').hidden=true;$('boot').hidden=true;$('start').hidden=false;
  $('room').textContent='团团的小窝';preview();roomUI();accUI();hud();
}

/* ---------- input ---------- */
function pos(e){var r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
cv.addEventListener('pointerdown',function(e){
  initAudio();
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  down=true;last=pos(e);
  if(!playing)return;
  if(Math.hypot(last.x-58,last.y-462)<45){jump=performance.now();say(['嘿嘿，好痒～','最喜欢你啦！','加油加油！'][Math.random()*3|0])}
  if(tool==phase&&auto<0){clean(last.x,last.y,58);fx_.push({x:last.x,y:last.y,vx:0,vy:0,g:0,r:58,k:'ring',life:.5});XhsPlatform.buzz(10)}
});
cv.addEventListener('pointermove',function(e){
  if(!down)return;
  var p=pos(e),n=Math.ceil(Math.hypot(p.x-last.x,p.y-last.y)/14)||1;
  for(var i=1;i<=n;i++)clean(last.x+(p.x-last.x)*i/n,last.y+(p.y-last.y)*i/n,38);
  last=p});
for(var ei=0;ei<3;ei++){var ev=['pointerup','pointercancel','lostpointercapture'][ei];cv.addEventListener(ev,function(){down=false})}
var tools=document.querySelectorAll('.tool');
for(var ti=0;ti<tools.length;ti++){  tools[ti].addEventListener('click',function(){var i=+this.dataset.i;initAudio();
  if(i>phase){say(phase==0?'先用小扫帚扫一扫哦':'要先打泡泡哦');return}
  if(i<phase){say('这一步已经完成啦');return}
  tool=i;tone(600,900,.1,.1);hud();XhsPlatform.buzz(10)},false)}
$('go').addEventListener('click',function(){initAudio();$('start').hidden=true;load(pick)},false);
$('next').addEventListener('click',function(){$('end').hidden=true;level<2?load(level+1):home()},false);
$('home').addEventListener('click',home,false);
$('mute').addEventListener('click',function(){save.mute=!save.mute;persist();$('mute').textContent=save.mute?'静音':'声开'},false);
$('mute').textContent=save.mute?'静音':'声开';

/* ---------- 成绩卡平台动作（仅玩完开心时展示） ----------
 * 相册写入必须发生在点击回调内（平台静态检测 JS-MEDIA-001），因此不经过封装层级，直接调用 miniTool。 */
$('act-save').addEventListener('click',function(){
  var src=$('shot').src,x=window.xhs&&window.xhs.miniTool;
  if(!x||typeof x.saveImageToPhotosAlbum!=='function'){XhsPlatform.toast('保存需在小红书 App 内');return}
  try{
    var r=window.xhs.miniTool.saveImageToPhotosAlbum({filePath:src});
    if(r&&r.then)r.then(function(res){if(res&&res.errMsg&&!/ok$/i.test(res.errMsg))XhsPlatform.toast('保存失败');else XhsPlatform.toast('已保存到相册')},function(){XhsPlatform.toast('保存失败')});
    else XhsPlatform.toast('已保存到相册');
  }catch(e){XhsPlatform.toast('保存失败')}
},false);
$('act-note').addEventListener('click',function(){
  var x=window.xhs&&window.xhs.miniTool;
  if(!x||typeof x.postNote!=='function'){XhsPlatform.toast('发笔记需在小红书 App 内');return}
  try{
    var r=window.xhs.miniTool.postNote({title:'团团的'+ROOMS[level]+'打扫完啦',content:'用时'+lastSecs+'秒·清洁度100%',pageType:'photo_publish',mediaInfo:{image_resources:[{url:$('shot').src}]}});
    if(r&&r.then)r.then(function(res){if(res&&res.errMsg&&!/ok$/i.test(res.errMsg))XhsPlatform.toast('发笔记失败');else XhsPlatform.toast('已拉起发笔记')},function(){XhsPlatform.toast('发笔记失败')});
    else XhsPlatform.toast('已拉起发笔记');
  }catch(e){XhsPlatform.toast('发笔记失败')}
},false);
$('act-reward').addEventListener('click',function(){XhsPlatform.rewardAuthor()},false);
$('act-follow').addEventListener('click',function(){XhsPlatform.followHint()},false);

/* ---------- loop ---------- */
function fit(){
  var s=$('stage'),k=Math.min((s.clientWidth-6)/W,(s.clientHeight-22)/H),d=Math.min(devicePixelRatio||1,2);
  cv.style.width=W*k+'px';cv.style.height=H*k+'px';
  cv.width=W*k*d;cv.height=H*k*d;
  g.setTransform(cv.width/W,0,0,cv.height/H,0,0)
}
window.addEventListener('resize',fit);
window.addEventListener('orientationchange',fit);
fit();
document.addEventListener('visibilitychange',function(){
  if(document.hidden){paused=true;pauseAt=performance.now();}
  else if(paused){paused=false;var d=performance.now()-pauseAt;t0+=d;jump+=d;sayT+=d;}
});
var pv=$('petPrev'),pg=pv.getContext('2d');pv.width=340;pv.height=320;
var prev=0;
function loop(t){
  if(document.hidden){requestAnimationFrame(loop);return;}
  var dt=Math.min(3,(t-prev)/16.7||1);prev=t;
  if(auto>=0)stepAuto();
  g.clearRect(0,0,W,H);
  for(var ci=0;ci<3;ci++)g.drawImage([cleanC,stainC,mudC][ci],0,0,W,H);
  if(phase==0)for(var i=0;i<items.length;i++){if(items[i].on)drawItem(g,items[i])}
  g.drawImage(foamC,0,0,W,H);
  var overall=phase>=3?1:(phase+count/N)/3,happy=t-jump<900;
  var hop=happy?Math.abs(Math.sin((t-jump)/140))*26:0;
  drawPet(g,58,462-hop,.95,phase>=3||happy?2:overall<.33?0:1,phase>=3?0:1-overall*1.1,save.acc,t);
  if(says&&t<sayT){g.font='bold 15px sans-serif';var w=g.measureText(says).width+24,bxp=14,byp=372-hop*.4;
    rr(g,bxp,byp,w,34,17,'#fff',2.5);g.fillStyle=INK;g.textBaseline='middle';g.fillText(says,bxp+12,byp+18)}
  fx_=fx_.filter(function(p){return p.life>0});
  for(var fi=0;fi<fx_.length;fi++){var p=fx_[fi];
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.life-=.018*dt;
    g.globalAlpha=Math.max(0,Math.min(1,p.life*2));
    if(p.k=='item'){p.it.x=p.x;p.it.y=p.y;p.it.a+=.2;drawItem(g,p.it)}
    else if(p.k=='star')star(g,p.x,p.y,p.r,'#ffc93f');
    else if(p.k=='heart')heart(g,p.x,p.y,p.r*.7,'#ff7fa8');
    else if(p.k=='ring'){g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(p.x,p.y,p.r*(1.3-p.life*1.2),0,7);g.stroke()}
    else el(g,p.x,p.y,p.r,p.r,p.k=='drop'?'#6cc6f2':'#8a5a3b',0)}
  g.globalAlpha=1;
  if(!$('start').hidden){pg.setTransform(2,0,0,2,0,0);pg.clearRect(0,0,170,160);drawPet(pg,85,90,1.35,1,0,save.acc,t)}
  requestAnimationFrame(loop);
}
function boot(){home();requestAnimationFrame(loop)}

/* ---------- 启动：平台初始化 → 读存档 → 首屏 ---------- */
XhsPlatform.init().then(function(){
  return XhsPlatform.readStorage('tuantuan');
}).then(function(s){
  if(s){try{Object.assign(save,s)}catch(e){}}
  $('mute').textContent=save.mute?'静音':'声开';
  $('boot').hidden=true;
  $('act-reward').style.display=XhsPlatform.rewardEntryVisible()?'inline-block':'none';
  boot();
});
