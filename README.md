# S6-POD-019 — 小程序节目页 `pages/podcast/episode`

ClawHunt 工单 **#2649** 的隔离实现：会员端小程序节目详情页，覆盖头图、主播放按钮、节目介绍折叠、章节跳转与高亮、嘉宾卡/引荐/相关推荐占位、其他平台收听、分享与 404 下线页。接口全部使用本仓库内的 mock。

## 目录

```
miniprogram/            小程序源码（原生 + 无构建链，devtools 直接可跑）
  pages/podcast/episode 本单页面（wxml/wxss/js/json）
  pages/index/          仅用于进入节目页的索引页
  components/           guest-card / referral-button / related-list 三个独立组件
  services/api.js       mock 接口（fetchEpisode / listEpisodes）
  utils/player.js       全局播放器服务（单例）
  utils/episode-logic.js 纯逻辑（行数估算、折叠判定、章节定位、分享路径）
  typings/episode.d.ts  接口数据契约（TypeScript 类型）
tests/                  Node 单测（node:test）
e2e/capture.js          devtools 自动化取证脚本（miniprogram-automator）
evidence/               截图与自动化运行日志
```

## 运行与测试

```bash
npm install
npm test                 # 13 条单测：折叠判定、章节定位、分享路径、播放器状态机
```

小程序侧用微信开发者工具打开**仓库根目录**（`project.config.json` 已把 `miniprogramRoot` 指向 `miniprogram/`，appid 为 `touristappid`，仅本地调试）：

```bash
# 1) 打开项目
/Applications/wechatwebdevtools.app/Contents/MacOS/cli open --project <repo> --port 19610
# 2) 开启自动化端口
/Applications/wechatwebdevtools.app/Contents/MacOS/cli auto --project <repo> --auto-port 9421
# 3) 跑取证脚本（截图 + 断言）
WS_ENDPOINT=ws://127.0.0.1:9421 npm run e2e
```

`npm run e2e` 会输出 `evidence/*.png` 与 `evidence/automation-log.txt`，任何一条断言失败即以非零码退出。

## 验收映射

| 验收标准（原文） | 实现 | 可复现验证 | 证据 |
|---|---|---|---|
| 1. 点击第 3 章后从该章 `start_sec` 开始播放，且第 3 章高亮（录屏） | `onChapterTap`：同集 `seek(start_sec)`，异集 `play(episode, start_sec)`；`syncPlayer` 每秒按 `resolveChapterIndex` 更新 `activeChapterIndex` | `npm run e2e` 中断言 `currentTimeSeconds≈420`、`activeChapterIndex===2`；`node --test tests/episode-logic.test.js` 覆盖章节定位 | `evidence/chapter-3-playback.mp4`（录屏：07:00 起播 + 高亮 + 时间推进）、`evidence/05-chapter-3-highlight.png`、`evidence/automation-log.txt` |
| 2. 节目介绍超过 8 行时折叠，点「展开」后显示全文（前后截图） | `measureIntro` 先量真实渲染高度，失败时用 `estimateLines` 兜底；`.intro.collapsed` 限制 `max-height: 352rpx`（8×44rpx） | `npm run e2e` 断言默认 `introCollapsed===true`、点击后为 `false`；单测覆盖 8 行边界 | `evidence/01-normal-collapsed.png`、`evidence/02-normal-expanded.png` |
| 3. mock 返回 404 时显示「节目已下线」页（截图） | `api.fetchEpisode` 对未知 slug 返回 `{status:404}`，页面 `isOffline` 分支渲染下线页 | `npm run e2e` 打开 `founder-ep-099` 断言 `offline===true` | `evidence/04-offline.png` |
| 4. 分享路径包含 slug 与 `from=share`（单元测试） | `onShareAppMessage` 调 `buildSharePath(slug,'share')` | `tests/episode-logic.test.js` 精确断言字符串；e2e 另做运行期复核 | `evidence/automation-log.txt` |

范围附加项（非 AC，但需求正文要求）：

- 合作内容披露条：`is_sponsored` + `sponsor_disclosure` → `evidence/03-sponsored-disclosure.png`。
- 两种 play 类型：`self_hosted` 走全局播放器；`external_embed` 复制链接并提示（小程序不能拉起外部 App），见 `founder-ep-015`。
- 嘉宾卡、请平台引荐、相关推荐：三个独立组件，本单只放占位与传参（`guest` / `cta` / `items`），事件向上抛。
- 其他平台收听：列出平台名，点击复制链接并 toast。

## 实现说明与边界

- **播放进度是模拟的**：mock 没有音频文件，`utils/player.js` 用 250ms 定时器推进进度，对外接口与 `InnerAudioContext` 一致。接入真实音频只需把 `_tick` 换成 `audio.onTimeUpdate`，页面代码不改。
- **折叠判定双重保障**：优先用 `createSelectorQuery` 的真实高度（`line-height: 44rpx`），量不到时用 `estimateLines`（CJK 1 字宽 / ASCII 0.55 字宽、每行 18 字）兜底；两条路径都有单测。
- **TypeScript 约定**：本单交付原生 JS + `typings/episode.d.ts` 数据契约，未引入 TS 构建链（devtools 免编译即可跑）。若接入统一构建，把 `episode.js` 按 `.d.ts` 迁移即可。
- **对接点**：`services/api.js` 的 `fetchEpisode(slug)` 换成 `wx.request GET /api/mini/podcast/episodes/{slug}`，返回体结构不变；404 时接口返回 HTTP 404 或 `{status:404}`。依赖 S3-MINI（会员小程序 v1）的全局播放器时，把 `utils/player.js` 替换为其导出即可。
- **数据**：全部为虚构数据（人名、机构、链接均为 `example.invalid`），不含真实个人信息或客户名称。
- **无第三方 SDK**：不引入任何会向境外发送数据的 SDK；`other_platforms` 只做复制链接，不发起网络请求。

## 已知限制

- **录屏为屏幕录制后裁剪**：`evidence/chapter-3-playback.mp4` 用 macOS `screencapture -v` 录制开发者工具窗口，再裁剪到手机屏幕区域（12s，含点第 3 章、07:00 起播、章节高亮与时间推进）。devtools 的 `captureScreenshot` 接口在 `touristappid` 下连续调用会返回同一缓存帧，所以截图仍只用于静态状态。
- 真机未验证：当前证据来自微信开发者工具（`touristappid`），真机需替换 appid 后复验 `wx.setClipboardData` 与分享面板表现。
