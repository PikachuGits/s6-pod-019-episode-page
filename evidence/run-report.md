# 运行报告 — #2649 S6-POD-019（返修版 v2：TypeScript + TDesign）

- 运行时间：2026-12-08 12:50–12:52（Asia/Shanghai，含界面/组件优化复测）
- 环境：macOS · 微信开发者工具 1.06.2504030（`touristappid`）· Node v22.23.4 · tdesign-miniprogram 1.18.0
- 自动化：`miniprogram-automator` 连接 `ws://127.0.0.1:9420`

## 静态检查

命令：`npm run typecheck`（`tsc -p tsconfig.json`，覆盖 miniprogram / tests / e2e）
结果：**0 error**（完整输出 `typecheck-output.txt`）。

## 单测（node:test）

命令：`npm test`（`tsx --test tests/*.test.ts`）　结果：**16 passed**（完整输出 `unit-test-output.txt`）
覆盖：行数估算与 8 行折叠边界、章节定位、分享路径、时间格式化、进度夹取、播放器状态机（play/seek/toggle/subscribe）、rich-text 消毒（结构标签白名单）、复制链接主机白名单（运行时配置）。

## 端到端取证（automator）

命令：`WS_ENDPOINT=ws://127.0.0.1:9420 npm run e2e`　结果：**17 条断言全部通过**（`automation-log.txt`，末尾 `ALL ASSERTIONS PASSED`）

| 场景 | 断言 | 截图 |
|---|---|---|
| 普通节目 | 长介绍判定可折叠、默认折叠 | `01-normal-collapsed.png` |
| 展开 | 点击后 `introCollapsed=false` | `02-normal-expanded.png` |
| 章节列表 | 12 项、时间列格式化为 `mm:ss` | `05-chapter-3-highlight.png` |
| 可复用组件 | `chapter-list` / `platform-list` / `guest-card` 三个组件均已在页面挂载 | 日志 |
| 合作内容 | `disclosureVisible=true` 显示披露条 | `03-sponsored-disclosure.png` |
| 404 | `offline=true` 显示「节目已下线」 | `04-offline.png` |
| 第 3 章 | 从 `start_sec=420` 播放、`activeChapterIndex=2` 高亮 +「正在播放」标签 | `05-chapter-3-highlight.png`、`chapter-3-playback.mp4` |
| 播放/暂停 | 播放中点击主按钮切暂停、再点恢复（同一秒内也要刷新） | 日志 |
| TDesign 组件 | 嘉宾卡（`t-cell`+`t-avatar`）、相关推荐、平台列表（`t-cell`+`t-tag`）渲染 | `06-tdesign-platforms.png` |
| 分享 | 路径为 `/pages/podcast/episode?slug=founder-ep-014&from=share` | 日志 |

## 限制

- 截图来自开发者工具渲染，非真机；播放进度为模拟时钟（mock 无音频文件），接入真实音频后需把定时器换成 `onTimeUpdate` 复验。
- 录屏：`chapter-3-playback.mp4`（10s）为本次提交界面，`screencapture` 录制模拟器区域后裁剪，内容为 00:00 暂停 → 点第 3 章 → 07:00 起播 → 章节高亮 → 时间推进。
- 自动化脚本不使用 `page.$()` / `page.$$()`：本机 devtools 1.06 下这两个方法会挂起不返回，断言改为通过 `mp.evaluate` 读页面实例数据 + `wx.pageScrollTo` 定位截图，效果等价。
