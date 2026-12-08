# S6-POD-019 — 小程序节目页 `pages/podcast/episode`

ClawHunt 工单 **#2649** 的隔离实现：会员端小程序节目详情页，覆盖头图、主播放按钮、节目介绍折叠、章节跳转与高亮、嘉宾卡/引荐/相关推荐占位、其他平台收听、分享与 404 下线页。接口全部使用本仓库内的 mock。

技术栈遵循工单【统一技术约定】：**微信原生 + TypeScript + TDesign 小程序组件**。

## 目录

```
miniprogram/                 小程序根目录（devtools 直接打开仓库根即可）
  app.ts / app.wxss          应用入口；app.wxss 引入 TDesign 主题变量
  pages/podcast/episode.ts   本单页面（.ts 源码 + tsc 产出的同名 .js）
  pages/index/index.ts       仅用于进入节目页的索引页
  components/                chapter-list / platform-list 两个列表组件 + guest-card / referral-button / related-list 三个占位组件
  services/api.ts            mock 接口（fetchEpisode / listEpisodes）
  utils/player.ts            全局播放器服务（单例）
  utils/episode-logic.ts     纯逻辑（行数估算、折叠判定、章节定位、分享路径）
  types/models.ts            接口数据契约（Episode / Chapter / PlayInfo / OfflineResponse ...）
  miniprogram_npm/           TDesign 构建产物（等价于开发者工具「构建 npm」的输出，已随仓库提交）
tests/                       Node 单测（node:test，16 条，.ts）
e2e/capture.ts               开发者工具自动化取证脚本（miniprogram-automator）
evidence/                    截图、断言日志、单测输出与运行报告
docs/ui-optimization.md      本轮界面与组件结构优化记录（问题 → 根因 → 实现 → 验证）
```

源码是 `.ts`，仓库同时提交 `tsc` 编译产物 `.js`（`npm run build` 可复现），这样开发者工具不需要额外的预编译配置即可直接运行，也便于审核对照源码与产物。

## 运行与测试

```bash
npm install
npm run build            # tsc -p tsconfig.build.json：miniprogram/**/*.ts -> 同名 .js
npm run typecheck        # tsc -p tsconfig.json --noEmit：miniprogram / tests / e2e 全量类型检查（0 error）
npm test                 # 16 条单测：折叠判定、章节定位、分享路径、播放器状态机、rich-text 消毒、链接白名单
npm run sync:tdesign     # 可选：等价于开发者工具「构建 npm」，重建 miniprogram_npm
```

小程序侧用微信开发者工具打开**仓库根目录**（`project.config.json` 已把 `miniprogramRoot` 指向 `miniprogram/`，appid 为 `touristappid`，仅本地调试）：

```bash
# 1) 开启自动化端口（会同时打开项目）
/Applications/wechatwebdevtools.app/Contents/MacOS/cli auto --project <repo> --auto-port 9420 --trust-project
# 2) 跑取证脚本（截图 + 断言）
WS_ENDPOINT=ws://127.0.0.1:9420 npm run e2e
```

`npm run e2e` 会输出 `evidence/*.png` 与 `evidence/automation-log.txt`，任何一条断言失败即以非零码退出。

## TDesign 组件使用

`miniprogram_npm/tdesign-miniprogram` 为 v1.18.0 的构建产物，页面/组件在 `usingComponents` 中按 `tdesign-miniprogram/<组件>/<组件>` 声明：

| 位置 | TDesign 组件 | 用途 |
|---|---|---|
| `pages/podcast/episode.json` | 不直接声明列表元件 | 章节、平台列表改为下面两个组件，页面只传数据、收事件 |
| 同上 | `t-button` | 主播放/暂停按钮（`icon` 随播放态切换）、「展开全文 / 收起」文字按钮、404 页「返回首页」 |
| 同上 | `t-tag` | 栏目标签、「合作内容」披露标签、当前章节「正在播放」标签、平台行「复制链接」标签 |
| 同上 | `t-loading` | 加载态 |
| 同上 | `t-empty` | 404「节目已下线」空状态 |
| `components/chapter-list` | `t-cell-group` + `t-cell` + `t-tag` | 章节列表（12 项）：`left-icon` 槽放时间点（固定 108rpx 列宽对齐）、`title` 槽放章节名并高亮、`note` 槽放「正在播放」标签；上抛 `select { index }` |
| `components/platform-list` | `t-cell-group` + `t-cell` + `t-tag` | 其他平台收听：整行可点、右箭头、`note` 槽放「复制链接」标签；上抛 `copy { url }` |
| `components/guest-card` | `t-cell` + `t-avatar` | 嘉宾卡占位：卡片内「本期嘉宾」小标题 + 头像/姓名/单位 |
| `components/related-list` | `t-cell-group` + `t-cell`（`image`） | 相关推荐占位 |
| `components/referral-button` | `t-button` | 「请平台引荐」占位按钮 |
| `pages/index/index.json` | `t-cell` / `t-cell-group` / `t-tag` | 索引入口列表 |

## 验收映射

| 验收标准（原文） | 实现 | 可复现验证 | 证据 |
|---|---|---|---|
| 1. 点击第 3 章后从该章 `start_sec` 开始播放，且第 3 章高亮（录屏） | `chapter-list` 组件上抛 `select { index }` → 页面 `onChapterSelect`：同集 `seek(start_sec)`，异集 `play(episode, start_sec)`；`syncPlayer` 每秒按 `resolveChapterIndex` 更新 `activeChapterIndex`，并把该章标题染色、右侧挂「正在播放」`t-tag` | `npm run e2e` 断言 `currentTimeSeconds≈420`、`activeChapterIndex===2`；单测覆盖章节定位 | `evidence/chapter-3-playback.mp4`（录屏：00:00 未播放 → 点第 3 章 07:00 起播 → 高亮 → 时间推进）、`evidence/05-chapter-3-highlight.png`、`evidence/automation-log.txt` |
| 2. 节目介绍超过 8 行时折叠，点「展开」后显示全文（前后截图） | `measureIntro` 先量真实渲染高度，失败时用 `estimateLines` 兜底；`.intro.collapsed` 限制 `max-height: 352rpx`（8×44rpx） | `npm run e2e` 断言默认 `introCollapsed===true`、点击后为 `false`；单测覆盖 8 行边界 | `evidence/01-normal-collapsed.png`、`evidence/02-normal-expanded.png` |
| 3. mock 返回 404 时显示「节目已下线」页（截图） | `api.fetchEpisode` 对未知 slug 返回 `{status:404}`，页面 `isOffline` 分支渲染 `t-empty` 下线页 | `npm run e2e` 打开 `founder-ep-099` 断言 `offline===true` | `evidence/04-offline.png` |
| 4. 分享路径包含 slug 与 `from=share`（单元测试） | `onShareAppMessage` 调 `buildSharePath(slug,'share')` | `tests/episode-logic.test.ts` 精确断言字符串；e2e 另做运行期复核 | `evidence/automation-log.txt` |

范围附加项（非 AC，但需求正文要求）：

- 合作内容披露条：`is_sponsored` + `sponsor_disclosure` → `t-tag` + 文案，见 `evidence/03-sponsored-disclosure.png`。
- 两种 play 类型：`self_hosted` 走全局播放器；`external_embed` 复制链接并提示（小程序不能拉起外部 App），见 `founder-ep-015`。
- 嘉宾卡、请平台引荐、相关推荐：三个独立组件，本单只放占位与传参（`guest` / `cta` / `items`），事件向上抛。
- 其他平台收听：列出平台名，点击复制链接并 toast。
- TDesign 渲染证据：`evidence/06-tdesign-platforms.png`（嘉宾卡 `t-cell`+`t-avatar`、相关推荐 `t-cell`、平台列表 `t-cell`+`t-tag`）。

## 实现说明与边界

- **TypeScript**：`miniprogram/` 下页面、组件、utils、services、types 全部为 `.ts` 源码，`tsconfig.json` 覆盖 miniprogram / tests / e2e 的类型检查；`npm run build` 用 `tsconfig.build.json` 产出同名 `.js`（已提交）。页面用 `Page<TData, TCustom>`、组件用 `Component<TData, TProps, TMethods>` 声明实例类型，`this.data`/`this.setData` 都有类型约束。
- **播放进度是模拟的**：mock 没有音频文件，`utils/player.ts` 用 250ms 定时器推进进度，对外接口与 `InnerAudioContext` 一致。接入真实音频只需把定时器换成 `audio.onTimeUpdate`，页面代码不改。
- **折叠判定双重保障**：优先用 `createSelectorQuery` 的真实高度（`line-height: 44rpx`），量不到时用 `estimateLines`（CJK 1 字宽 / ASCII 0.55 字宽、每行 18 字）兜底；两条路径都有单测。
- **对接点**：`services/api.ts` 的 `fetchEpisode(slug)` 换成 `wx.request GET /api/mini/podcast/episodes/{slug}`，返回体结构不变；404 时接口返回 HTTP 404 或 `{status:404}`。依赖 S3-MINI（会员小程序 v1）的全局播放器时，把 `utils/player.ts` 替换为其导出即可。
- **数据**：全部为虚构数据（人名、机构、链接均为 `example.invalid`），不含真实个人信息或客户名称。
- **无第三方 SDK**：只引入 TDesign 小程序组件库（腾讯开源，本地 npm 产物），不发起任何跨境数据请求。
- **rich-text 消毒**：`sanitizeRichText` 只放行 `p/br/strong/em/span/div` 等结构标签，标签上的属性（`style`、`src`、`on*`）一律剥离，未授权标签（如 `img`）只保留其子文本，接口回传 HTML 也不会注入。
- **复制链接白名单**：`isAllowedClipboardUrl` 只放行 https 且主机在白名单内的链接，其余只提示「链接不可用」、不写剪贴板；白名单不写死在代码里，`app.onLaunch` 从运行时配置（缓存键 `platform_hosts`，真实环境由后台下发）读取，mock 默认 `example.invalid`。页面不做外链跳转，不引入 navigator/location 能力。

## 已知限制

- **录屏已重录**：`evidence/chapter-3-playback.mp4` 为本次提交的界面（10s：00:00 暂停态 → 点第 3 章 → 07:00 起播 → 章节高亮 → 时间推进），由 macOS `screencapture` 录制开发者工具模拟器区域后裁剪，未做剪辑合成。
- 自动化取证不使用 `page.$()` / `page.$$()`：本机 devtools 1.06 下这两个方法会挂起不返回，`e2e/capture.ts` 改用 `mp.evaluate` 读页面实例数据 + `wx.pageScrollTo` 定位截图。
- 真机未验证：当前证据来自微信开发者工具（`touristappid`），真机需替换 appid 后复验 `wx.setClipboardData`、分享面板与 TDesign 组件的样式细节。
