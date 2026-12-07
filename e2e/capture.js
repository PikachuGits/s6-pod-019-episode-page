/**
 * devtools 自动化取证脚本（miniprogram-automator）。
 *
 * 前置：
 *   1) 微信开发者工具已打开本仓库（project.config.json 在仓库根）
 *   2) cli auto --project <仓库根> --auto-port 9420
 * 运行：
 *   WS_ENDPOINT=ws://127.0.0.1:9420 node e2e/capture.js
 *
 * 产出：evidence/*.png 与 evidence/automation-log.txt
 */

const fs = require('fs');
const path = require('path');
const automator = require('miniprogram-automator');

const WS = process.env.WS_ENDPOINT || 'ws://127.0.0.1:9420';
const EVIDENCE = path.join(__dirname, '..', 'evidence');
const LOG = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function record(line) {
  const text = `[${new Date().toISOString()}] ${line}`;
  LOG.push(text);
  console.log(text);
}

function assert(cond, message) {
  if (!cond) throw new Error(`ASSERT FAILED: ${message}`);
  record(`PASS ${message}`);
}

async function openEpisode(mp, slug) {
  await mp.evaluate((s) => {
    wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(s)}` });
  }, slug);
  await sleep(900);
  return mp.currentPage();
}

async function shot(mp, name) {
  const file = path.join(EVIDENCE, name);
  await mp.screenshot({ path: file });
  record(`screenshot ${name}`);
  return file;
}

async function pageState(mp) {
  return mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1];
    return {
      path: page.route,
      data: {
        slug: page.data.slug,
        offline: page.data.offline,
        introCollapsed: page.data.introCollapsed,
        introExpandable: page.data.introExpandable,
        activeChapterIndex: page.data.activeChapterIndex,
        playing: page.data.playing,
        currentTimeSeconds: page.data.currentTimeSeconds,
        disclosureVisible: page.data.disclosureVisible,
      },
    };
  });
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
    const page = getCurrentPages().slice(-1)[0];
    page.onToggleIntro();
  });
  await sleep(400);
  state = await pageState(mp);
  assert(state.data.introCollapsed === false, '点击「展开」后显示全文');
  await shot(mp, '02-normal-expanded.png');

  // 2) 合作内容：披露条（范围要求）
  await openEpisode(mp, 'founder-ep-015');
  state = await pageState(mp);
  assert(state.data.disclosureVisible === true, '合作内容显示披露条');
  await shot(mp, '03-sponsored-disclosure.png');

  // 3) 404 已下线（AC3）
  await openEpisode(mp, 'founder-ep-099');
  state = await pageState(mp);
  assert(state.data.offline === true, 'mock 404 显示「节目已下线」');
  await shot(mp, '04-offline.png');

  // 4) 第 3 章跳转 + 高亮（AC1）
  await openEpisode(mp, 'founder-ep-014');
  const chapterStart = await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0];
    const chapter = page.data.episode.chapters[2];
    page.onChapterTap({ currentTarget: { dataset: { index: 2 } } });
    return { start: chapter.start_sec, title: chapter.title };
  });
  await sleep(1200);
  state = await pageState(mp);
  assert(state.data.playing === true, '播放器进入播放态');
  assert(Math.abs(state.data.currentTimeSeconds - chapterStart.start) < 1.5,
    `从第 3 章 start_sec=${chapterStart.start} 开始播放（当前 ${Number(state.data.currentTimeSeconds).toFixed(1)}s）`);
  assert(state.data.activeChapterIndex === 2, '第 3 章高亮（activeChapterIndex=2）');
  await mp.evaluate(() => wx.pageScrollTo({ selector: '#chapter-2', duration: 0 }));
  await sleep(500);
  await shot(mp, '05-chapter-3-highlight.png');

  // 5) 分享路径（AC4 的运行期佐证；单测在 tests/episode-logic.test.js）
  const share = await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0];
    return page.onShareAppMessage();
  });
  assert(share.path === '/pages/podcast/episode?slug=founder-ep-014&from=share',
    `分享路径含 slug 与 from=share：${share.path}`);
  record(`share.title=${share.title}`);

  fs.writeFileSync(path.join(EVIDENCE, 'automation-log.txt'), LOG.join('\n') + '\n');
  record('ALL ASSERTIONS PASSED');
  await mp.disconnect();
  process.exit(0);
})().catch(async (err) => {
  record(`FAILED ${err.message}`);
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE, 'automation-log.txt'), LOG.join('\n') + '\n');
  process.exit(1);
});
