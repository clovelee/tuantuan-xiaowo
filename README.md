# 团团的小窝 · 多端适配

治愈系清洁小游戏《团团的小窝》的跨平台版本仓库：帮圆滚滚小宠物团团把被泥巴和落叶弄脏的小家打扫干净（扫一扫 → 打泡泡 → 冲干净），通关解锁小装扮。

同一套玩法，分别适配到不同互动内容平台：

| 端 | 目录 | 状态 | 说明 |
| --- | --- | --- | --- |
| 小红书小工具 | [`xhs/`](xhs/) | **v1.0.0 审核中**（2026-12-29 送审） | `casual_game` 类目，已通过平台安全检测与本机全流程自检 |
| 抖音小站 | [`douyin/`](douyin/) | 开发中 | 按官方 CLI（`douyin-interact-bridge-cli`）与创作规范适配Canvas 2D，Feed 沉浸流 + 详情页双场景 |
| 网页版（Web） | `web/`（待建） | 规划中 | 纯 H5，可直接在浏览器里玩，作为其他端的母版与演示页 |

## 目录结构

```
.
├── README.md
├── docs/
│   └── xhs-release.md      # 小红书端发布记录（appId、包 md5、审核状态、踩坑）
├── xhs/                    # 小红书小工具版本
│   ├── dist/               # 交付源码：index.html + platform.js + main.js（Chrome 61 基线，外置脚本）
│   ├── assets/             # 图标 logo.png（512×512）与封面 cover.jpg（900×1200）
│   ├── releases/           # 归档的 zip 交付包（含历史草稿）
│   └── _work/              # 自检 / 素材生成 / 上传送审脚本
├── douyin/                 # 抖音小站版本（开发中）
└── web/                    # 网页版（待建）
```

## 小红书端（xhs/）

- 运行：直接打开 `xhs/dist/index.html` 即可玩（容器能力缺失时自动降级，不报错）。
- 合规自检：`xhs_check.py xhs/dist`（硬禁项扫描 + zip 审计，0 warning 为通过）。
- 全流程回归：`python3 xhs/_work/play_test.py`（无头 Chrome 完成三关 + 结果页组件调用断言）。
- 素材生成：`python3 xhs/_work/gen_assets.py`（复用 `dist/main.js` 的 `drawPet` 同源绘制）。
- 打包 / 上传 / 送审：`xhs/_work/reupload.py`、`xhs/_work/submit.py`（走 redapp-cli 1.0.7，回执写在 `xhs/upload-kit/`，不入库）。

详见 [`docs/xhs-release.md`](docs/xhs-release.md)。

## 抖音小站（douyin/）

按官方流程：`douyin-interact-bridge-cli check / pack / preview / upload / publish`，规范要点见 `douyin/README.md`。

## 版本标签

| 标签 | 内容 |
| --- | --- |
| `xhs-v1.0.0` | 小红书小工具首个送审版本（结果页改版后） |
