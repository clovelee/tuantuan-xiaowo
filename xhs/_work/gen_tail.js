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
