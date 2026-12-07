# 运行报告 — #2649 S6-POD-019

- 运行时间：2026-12-07 13:05–13:08（Asia/Shanghai）
- 环境：macOS · 微信开发者工具 1.06.2504030（`touristappid`）· Node v22.23.4
- 自动化：`miniprogram-automator` 连接 `ws://127.0.0.1:9421`

## 单测（node:test）

命令：`npm test`　结果：**13 passed**（完整输出 `unit-test-output.txt`）
覆盖：行数估算与 8 行折叠边界、章节定位、分享路径、时间格式化、进度夹取、播放器状态机（play/seek/toggle/subscribe）。

## 端到端取证（automator）

命令：`WS_ENDPOINT=ws://127.0.0.1:9421 npm run e2e`　结果：**全部断言通过**（`automation-log.txt`）

| 场景 | 断言 | 截图 |
|---|---|---|
| 普通节目 | 长介绍判定可折叠、默认折叠 | `01-normal-collapsed.png` |
| 展开 | 点击后 `introCollapsed=false` | `02-normal-expanded.png` |
| 合作内容 | `disclosureVisible=true` 显示披露条 | `03-sponsored-disclosure.png` |
| 404 | `offline=true` 显示「节目已下线」 | `04-offline.png` |
| 第 3 章 | 从 `start_sec=420` 播放、`activeChapterIndex=2` 高亮 | `05-chapter-3-highlight.png` |
| 分享 | 路径为 `/pages/podcast/episode?slug=founder-ep-014&from=share` | 日志 |

## 限制

- 截图来自开发者工具渲染，非真机；播放进度为模拟时钟（mock 无音频文件），接入真实音频后需把 `_tick` 换成 `onTimeUpdate` 复验。
- 录屏未直接提供：按 AC 顺序执行 `npm run e2e` 即可复现全部动作，需要视频时对同一脚本录屏。
