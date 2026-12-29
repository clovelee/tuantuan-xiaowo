/* 小红书小工具平台适配层（Chrome 61 基线，外置经典脚本，无内联/无网络）
 * 在 index.html 中 <script defer src="./platform.js"></script>，且先于 main.js。
 * 可选配置（在 main.js 之前设置）：window.XHS_GAME_CONFIG = { storageKey:'tuantuan', rewardToastY:160, followText:'右上角···关注作者' };
 */
(function () {
'use strict';

var CFG = window.XHS_GAME_CONFIG || {};
var STORAGE_KEY = CFG.storageKey || 'tuantuan';
var followText = CFG.followText || '右上角···关注作者';

var miniTool = (window.xhs && window.xhs.miniTool) || null;
var STORAGE_MIN_CLIENT_VERSION = 9460;
var VIBRATE_MIN_CLIENT_VERSION = 9500;
var REWARD_MIN_CLIENT_VERSION = 9533;
var KEEP_SCREEN_MIN_CLIENT_VERSION = 9550;
var buildVersion = null;
var contentTopPx = 0;
var contentTop = 96;
var scale = 1;
var contentTopListener = null;
var toastFn = null;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function setScale(s) { scale = s || 1; if (contentTopPx > 0) contentTop = contentTopPx / scale; }

/* ---------- 顶部避让：capsule.bottom 与 safeArea.top 取较大值 +8px；无接口回退 96px ---------- */
function windowInfoTop(info) {
  var sa = info && info.safeArea, mb = (info && info.menuButtons) || {};
  var valid = function (r) { return r && r.width > 0 && r.height > 0; };
  var rects = valid(mb.capsule) ? [mb.capsule] : [mb.back, mb.me, mb.share].filter(valid);
  var top = rects.reduce(function (t, r) { return Math.max(t, r.bottom); },
                         sa && typeof sa.top === 'number' ? sa.top : 0);
  return top + 8;
}
function setContentTop(px) {
  if (!Number.isFinite(px) || px <= 0) return;
  contentTopPx = px;
  contentTop = px / scale;
  document.documentElement.style.setProperty('--content-top', px + 'px');
  if (typeof contentTopListener === 'function') contentTopListener(contentTop);
}
function readWindowInfo() {
  var env = window.xhs && window.xhs.launchOptions && window.xhs.launchOptions.miniToolEnv;
  if (env && env.windowInfo) setContentTop(windowInfoTop(env.windowInfo));
  if (!miniTool || typeof miniTool.getWindowInfo !== 'function') return Promise.resolve();
  try {
    return Promise.resolve(miniTool.getWindowInfo()).then(function (info) {
      setContentTop(windowInfoTop(info));
    }).catch(function () {});
  } catch (e) { return Promise.resolve(); }
}

/* ---------- 版本读取与能力门槛 ---------- */
function readBuildVersion(launchOptions) {
  var env = launchOptions && launchOptions.miniToolEnv;
  var value = env && env.buildVersion;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (!/^[1-9]\d{6,}$/.test(String(value))) return null;
  var v = Number(value);
  return Number.isSafeInteger(v) ? v : null;
}
function getBuildVersion() {
  var sync = readBuildVersion(window.xhs && window.xhs.launchOptions);
  if (sync !== null) return Promise.resolve(sync);
  if (!miniTool || typeof miniTool.getLaunchOptions !== 'function') return Promise.resolve(null);
  try {
    return Promise.resolve(miniTool.getLaunchOptions()).then(function (o) {
      return readBuildVersion(o);
    }).catch(function () { return null; });
  } catch (e) { return Promise.resolve(null); }
}
function isClientVersionAtLeast(min) {
  return buildVersion !== null && Math.floor(buildVersion / 1000) >= min;
}
function safeCall(fn) {
  try { Promise.resolve(fn()).catch(function () {}); } catch (e) {}
}

/* ---------- 容器 Storage（9.46+）；<9.46 才走浏览器兼容分支，版本未知不回退 ---------- */
function readStorage(key) {
  if (buildVersion === null) return Promise.resolve(null);
  if (isClientVersionAtLeast(STORAGE_MIN_CLIENT_VERSION) && miniTool && typeof miniTool.getStorage === 'function') {
    try {
      return Promise.resolve(miniTool.getStorage({ key: key })).then(function (r) {
        var data = r && r.data;
        if (data === null || data === undefined) return null;
        try { return JSON.parse(data); } catch (e) { return null; }
      }).catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  if (!isClientVersionAtLeast(STORAGE_MIN_CLIENT_VERSION)) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null) return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    } catch (e) { return null; }
  }
  return Promise.resolve(null);
}
function writeStorage(key, data) {
  if (buildVersion === null) return;
  var serialized;
  try { serialized = JSON.stringify(data); } catch (e) { return; }
  if (isClientVersionAtLeast(STORAGE_MIN_CLIENT_VERSION) && miniTool && typeof miniTool.setStorage === 'function') {
    safeCall(function () { return miniTool.setStorage({ key: key, data: serialized }); });
    return;
  }
  if (!isClientVersionAtLeast(STORAGE_MIN_CLIENT_VERSION)) {
    try { localStorage.setItem(key, serialized); } catch (e) {}
  }
}

/* ---------- 振动 / 常亮 / 赞赏 / 关注 ---------- */
function buzz(ms) {
  if (isClientVersionAtLeast(VIBRATE_MIN_CLIENT_VERSION) && miniTool && typeof miniTool.vibrateShort === 'function') {
    safeCall(function () { return miniTool.vibrateShort({ type: ms >= 100 ? 'heavy' : 'medium' }); });
    return;
  }
  if (!window.xhs) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }
}
function keepScreenOn(on) {
  if (isClientVersionAtLeast(KEEP_SCREEN_MIN_CLIENT_VERSION) && miniTool && typeof miniTool.setKeepScreenOn === 'function') {
    safeCall(function () { return miniTool.setKeepScreenOn({ keepScreenOn: !!on }); });
  }
}
function rewardEntryVisible() {
  return !window.xhs || isClientVersionAtLeast(REWARD_MIN_CLIENT_VERSION);
}
function toast(msg) {
  if (typeof toastFn === 'function') { toastFn(msg); return; }
  var el = document.getElementById('platform-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'platform-toast';
    el.style.cssText = 'position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);' +
      'max-width:78%;text-align:center;padding:9px 18px;border-radius:99px;background:#5b3550;color:#fff;font:14px -apple-system,sans-serif;' +
      'z-index:999;pointer-events:none;white-space:nowrap';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.display = '';
  setTimeout(function () { el.style.display = 'none'; }, 2200);
}
function followHint() { toast(followText); }
function rewardAuthor() {
  if (isClientVersionAtLeast(REWARD_MIN_CLIENT_VERSION) && miniTool && typeof miniTool.rewardAuthor === 'function') {
    try {
      return Promise.resolve(miniTool.rewardAuthor()).then(function (r) {
        if (r && r.errMsg && !/ok$/i.test(r.errMsg)) toast('赞赏暂不可用');
      }).catch(function () { toast('赞赏暂不可用'); });
    } catch (e) { toast('赞赏暂不可用'); return Promise.resolve(); }
  }
  toast(window.xhs ? '当前版本不支持赞赏' : '赞赏需在小红书 App 内');
  return Promise.resolve();
}

/* 注：成绩卡的「保存到相册」「发笔记」不在此封装——平台静态安全检测要求相册写入/发笔记直接位于
 * click 回调内（JS-MEDIA-001），因此由 main.js 的点击回调直接调用 miniTool。 */

/* ---------- 初始化 ---------- */
function init() {
  return readWindowInfo().then(function () {
    return getBuildVersion().then(function (v) {
      buildVersion = v;
      return readBest().then(function (b) { return b || 0; });
    });
  });
}
function readBest() {
  return readStorage(STORAGE_KEY + '_best').then(function (v) {
    var n = Number(v && v.best);
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
}
function writeBest(v) {
  writeStorage(STORAGE_KEY + '_best', { best: v });
}

window.XhsPlatform = {
  init: init,
  syncRewardBtn: function () {
    var b = document.getElementById('reward');
    if (b) b.style.display = rewardEntryVisible() ? '' : 'none';
  },
  setScale: setScale,
  onContentTop: function (fn) { contentTopListener = fn; },
  getContentTop: function () { return contentTop; },
  setToastFn: function (fn) { toastFn = fn; },
  toast: toast,
  isClientVersionAtLeast: isClientVersionAtLeast,
  getBuildVersion: function () { return buildVersion; },
  readStorage: readStorage,
  writeStorage: writeStorage,
  readBest: readBest,
  writeBest: writeBest,
  buzz: buzz,
  keepScreenOn: keepScreenOn,
  rewardEntryVisible: rewardEntryVisible,
  rewardAuthor: rewardAuthor,
  followHint: followHint
};

/* 后台暂停 rAF 与 AudioContext 由主游戏处理：visibilitychange 时取消并重置时间差 */
})();
