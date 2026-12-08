/**
 * devtools 自动化取证脚本（miniprogram-automator）。
 *
 * 前置：
 *   1) 微信开发者工具已打开本仓库（project.config.json 在仓库根）
 *   2) cli auto --project <仓库根> --auto-port 9420
 * 运行：
 *   WS_ENDPOINT=ws://127.0.0.1:9420 npm run e2e
 *
 * 产出：evidence/*.png 与 evidence/automation-log.txt
 */
import automator = require('miniprogram-automator');
import * as fs from 'node:fs';
import * as path from 'node:path';

const WS = process.env.WS_ENDPOINT || 'ws://127.0.0.1:9420';
const EVIDENCE = path.join(__dirname, '..', 'evidence');
const LOG: string[] = [];
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function record(line: string): void {
  const text = `[${new Date().toISOString()}] ${line}`;
  LOG.push(text);
  console.log(text);
}

function assert(cond: boolean, message: string): void {
  if (!cond) throw new Error(`ASSERT FAILED: ${message}`);
  record(`PASS ${message}`);
}

interface PageDataSnapshot {
  slug: string;
  offline: boolean;
  introCollapsed: boolean;
  introExpandable: boolean;
  activeChapterIndex: number;
  playing: boolean;
  currentTimeSeconds: number;
  disclosureVisible: boolean;
}

interface PageSnapshot {
  path: string;
  data: PageDataSnapshot;
}

type MiniProgram = Awaited<ReturnType<typeof automator.connect>>;

async function openEpisode(mp: MiniProgram, slug: string): Promise<void> {
  await mp.evaluate((s: string) => {
    wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(s)}` });
  }, slug);
  await sleep(900);
}

async function shot(mp: MiniProgram, name: string): Promise<void> {
  await mp.screenshot({ path: path.join(EVIDENCE, name) });
  record(`screenshot ${name}`);
}

async function pageState(mp: MiniProgram): Promise<PageSnapshot> {
  return mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1] as WechatMiniprogram.Page.Instance<
      Record<string, unknown>,
      Record<string, unknown>
    >;
    const data = page.data;
    return {
      path: page.route,
      data: {
        slug: data.slug,
        offline: data.offline,
        introCollapsed: data.introCollapsed,
        introExpandable: data.introExpandable,
        activeChapterIndex: data.activeChapterIndex,
        playing: data.playing,
        currentTimeSeconds: data.currentTimeSeconds,
        disclosureVisible: data.disclosureVisible,
      },
    };
  }) as Promise<PageSnapshot>;
}

(async () => {
  fs.mkdirSync(EVIDENCE, { recursive: true });
  const mp = await automator.connect({ wsEndpoint: WS });
  record(`connected ${WS}`);

  // 1) 普通节目：折叠态 + 展开态（AC2）
  await openEpisode(mp, 'founder-ep-014');
  let state = await pageState(mp);
  assert(state.path === 'pages/podcast/episode', '打开节目页');
  assert(state.data.introExpandable === true, '长介绍被判定为可折叠');
  assert(state.data.introCollapsed === true, '默认折叠（超过 8 行）');
  await shot(mp, '01-normal-collapsed.png');

  await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0] as unknown as { onToggleIntro(): void };
    page.onToggleIntro();
  });
  await sleep(400);
  state = await pageState(mp);
  assert(state.data.introCollapsed === false, '点击「展开」后显示全文');
  await shot(mp, '02-normal-expanded.png');

  // 2) 章节列表数据（渲染在 TDesign t-cell 上）：12 项，且时间点已格式化
  const chapters = (await mp.evaluate(() => {
    const pages = getCurrentPages();
    const current = pages[pages.length - 1] as unknown as {
      data: { episode: { chapters: Array<{ start_text: string }> } };
    };
    return current.data.episode.chapters.map((chapter) => chapter.start_text);
  })) as string[];
  assert(chapters.length === 12, `章节列表共 ${chapters.length} 项（t-cell 列表数据）`);
  assert(chapters[0] === '00:00' && chapters[2] === '07:00', '章节时间列已格式化为 mm:ss');

  // 可复用组件已在页面上挂载（chapter-list / platform-list 内部用 TDesign 列表项）
  const mounted = (await mp.evaluate(() => {
    const pages = getCurrentPages();
    const current = pages[pages.length - 1] as unknown as {
      selectComponent(selector: string): unknown;
    };
    return {
      chapterList: !!current.selectComponent('#chapter-list'),
      platformList: !!current.selectComponent('#platform-list'),
      guestCard: !!current.selectComponent('#guest-card-block'),
    };
  })) as { chapterList: boolean; platformList: boolean; guestCard: boolean };
  assert(mounted.chapterList, 'chapter-list 组件已挂载');
  assert(mounted.platformList, 'platform-list 组件已挂载');
  assert(mounted.guestCard, 'guest-card 组件已挂载');

  // 3) 合作内容：披露条（范围要求）
  await openEpisode(mp, 'founder-ep-015');
  state = await pageState(mp);
  assert(state.data.disclosureVisible === true, '合作内容显示披露条');
  await shot(mp, '03-sponsored-disclosure.png');

  // 4) 404 已下线（AC3）
  await openEpisode(mp, 'founder-ep-099');
  state = await pageState(mp);
  assert(state.data.offline === true, 'mock 404 显示「节目已下线」');
  await shot(mp, '04-offline.png');

  // 5) 第 3 章跳转 + 高亮（AC1）
  await openEpisode(mp, 'founder-ep-014');
  const chapterStart = await mp.evaluate(() => {
    const pages = getCurrentPages();
    const current = pages[pages.length - 1] as unknown as {
      data: { episode: { chapters: Array<{ start_sec: number; title: string }> } };
      onChapterSelect(e: { detail: { index: number } }): void;
    };
    const chapter = current.data.episode.chapters[2];
    current.onChapterSelect({ detail: { index: 2 } });
    return { start: chapter.start_sec, title: chapter.title };
  }) as { start: number; title: string };
  await sleep(1200);
  state = await pageState(mp);
  assert(state.data.playing === true, '播放器进入播放态');
  assert(
    Math.abs(state.data.currentTimeSeconds - chapterStart.start) < 1.5,
    `从第 3 章 start_sec=${chapterStart.start} 开始播放（当前 ${Number(state.data.currentTimeSeconds).toFixed(1)}s）`,
  );
  assert(state.data.activeChapterIndex === 2, '第 3 章高亮（activeChapterIndex=2）');
  await mp.evaluate(() => {
    wx.pageScrollTo({ selector: '#chapter-section', duration: 0 });
  });
  await sleep(500);
  await shot(mp, '05-chapter-3-highlight.png');

  // 7) 播放中点击主按钮切暂停 / 再点恢复：seek 与暂停可能落在同一秒，视图必须跟着变
  await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0] as unknown as { onMainPlay(): void };
    page.onMainPlay();
  });
  await sleep(400);
  state = await pageState(mp);
  assert(state.data.playing === false, '播放中点击主按钮切为暂停');
  await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0] as unknown as { onMainPlay(): void };
    page.onMainPlay();
  });
  await sleep(400);
  state = await pageState(mp);
  assert(state.data.playing === true, '暂停后再点主按钮恢复播放');

  // 8) TDesign 平台列表：t-cell（标题）+ t-tag（复制链接）的可见证据
  await mp.evaluate(() => {
    wx.pageScrollTo({ selector: '#other-platforms', duration: 0 });
  });
  await sleep(500);
  await shot(mp, '06-tdesign-platforms.png');

  // 6) 分享路径（AC4 的运行期佐证；单测在 tests/episode-logic.test.ts）
  const share = (await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0] as unknown as {
      onShareAppMessage(): { title: string; path: string };
    };
    return page.onShareAppMessage();
  })) as { title: string; path: string };
  assert(
    share.path === '/pages/podcast/episode?slug=founder-ep-014&from=share',
    `分享路径含 slug 与 from=share：${share.path}`,
  );
  record(`share.title=${share.title}`);

  fs.writeFileSync(path.join(EVIDENCE, 'automation-log.txt'), LOG.join('\n') + '\n');
  record('ALL ASSERTIONS PASSED');
  mp.disconnect();
  process.exit(0);
})().catch((err: Error) => {
  record(`FAILED ${err.message}`);
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE, 'automation-log.txt'), LOG.join('\n') + '\n');
  process.exit(1);
});
