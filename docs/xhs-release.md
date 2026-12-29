# 小红书小工具《团团的小窝》发布记录

## 当前状态

- **正式 appId**：`6b33c7aebb4689001553d289`
- **版本**：1.0.0
- **审核状态**：1 · 审核中（2026-12-29 22:50 送审，`rejectReason` 为空）
- **送审时间**：2026-12-29
- **预览草稿 appId**（扫码用，已失效）：`6b33c4c2bb4689001553d23d`

## 送审内容（submit.json）

| 字段 | 值 |
| --- | --- |
| appName | 团团的小窝（5 字） |
| slogan | 帮圆滚滚小宠物打扫小窝（11 字） |
| categories | `casual_game` |
| authorizations | `photos`（保存到相册、发笔记引用图片） |
| paySetting | `payMode: 0`（免费） |
| rewardAbility | 开启，赠言「喜欢就赏颗小糖果吧」 |
| advancedAbilities | 无 |

## 交付包版本

| 文件 | 大小 | md5 | 说明 |
| --- | --- | --- | --- |
| `releases/tuantuan-xhs-1.0.0-draft1.zip` | 15,840 B | `d184855f861b414d3c43ac03f3382027` | 首次上传，被平台安全检测 **JS-MEDIA-001** 驳回 |
| `releases/tuantuan-xhs-1.0.0-draft2.zip` | 16,176 B | `abba76e86c75acb26adc72a8730c4154` | 改为点击回调内直调 `miniTool` 后通过检测；用于预览码 v1 |
| `releases/tuantuan-xhs-1.0.0.zip` | 16,133 B | `c543611fd5fa16f87a817ebb2f00df2b` | **送审包**：结果页改版（去礼物行与装扮行、按钮两行、压缩高度） |

三版均只含 3 个文件：`index.html` / `platform.js` / `main.js`。

## 适配要点

- **Chrome 61 基线**：无 `?.` / `??` / `.at()` / `inset` / `gap` / 原生 `roundRect` 依赖、无 `ResizeObserver`；脚本全部外置 `defer` 经典脚本，无内联脚本、无行内事件。
- **胶囊避让**：`--content-top` 取 `getWindowInfo` 胶囊信息 + 8px，无接口时回退 96px。
- **容器能力**（按客户端版本门控）：Storage 9.46+、振动 9.50+、常亮 9.55+、赞赏 9.53.3+、窗口信息胶囊 9.55+。
- **结果页**：对比卡 750×800 画布（页面显示 max-width 270px），标题下不带副文案，无装扮选择行；操作按钮两行：
  - 第一行：保存到相册、发笔记
  - 第二行：赞赏支持、关注作者
  - 卡片实测高度 539px（视口 852 时占 0.63）。

## 平台坑位记录

1. **JS-MEDIA-001**：`saveImageToPhotosAlbum` / `postNote` 必须直接位于 click 回调内，经封装函数调用会被静态检测驳回 → 在 `main.js` 的两个 click 监听里直连 `window.xhs.miniTool.*`，`platform.js` 不保留封装。
2. **`#boot` 的 `display:flex` 覆盖 `hidden` 属性** → 补 `#boot[hidden]{display:none}`。
3. **赞赏按钮 `.end-btn.reward{display:none}` 被内联 `display:''` 覆盖** → JS 里显式设 `display:'inline-block'`。
4. **`rr()` 走原生 `roundRect` 分支未 `beginPath()`** → 残留裁剪路径导致对比卡被黄色填满，入口统一 `beginPath()`。
5. 在线文档（`miniapp-sandbox.xiaohongshu.com/minitool/doc`）与本地基线比对：`getWindowInfo` 胶囊避让提升至 9.55+；新增 `share`（9.53+）、`saveMediaToPhotosAlbum`（9.56+）、`postNote.mentionAuthor`（9.62+）。GitHub `clovelee/platform-agent-guides` 返回 404。

## 复现命令

```bash
# 语法 + 合规自查
node --check xhs/dist/main.js && node --check xhs/dist/platform.js
python3 <启动包>/bootstrap/xhs_check.py xhs/dist

# 全流程回归（无头 Chrome，393×852，胶囊 88）
python3 xhs/_work/play_test.py

# 打包 / 重传 / 送审（redapp-cli）
python3 xhs/_work/reupload.py   # upload pkg + 同步 submit.json / preview.json
python3 xhs/_work/submit.py     # submit dry-run + confirm + status
```
