import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import * as logic from '../miniprogram/utils/episode-logic';
import type { EpisodeResponse, RichTextNode } from '../miniprogram/types/models';

test('nodesToText 递归取纯文本', () => {
  const nodes: RichTextNode[] = [{ type: 'text', text: '第一段' }, { type: 'text', text: '第二段' }];
  assert.equal(logic.nodesToText(nodes), '第一段第二段');
  assert.equal(logic.nodesToText(null), '');
});

test('estimateLines：短文本 1 行，长文本多行', () => {
  assert.equal(logic.estimateLines('短句', 18), 1);
  assert.ok(logic.estimateLines('一'.repeat(60), 18) >= 4);
});

test('shouldCollapse：超过 8 行折叠，8 行及以内不折叠', () => {
  assert.equal(logic.shouldCollapse({ lines: 8 }), false);
  assert.equal(logic.shouldCollapse({ lines: 9 }), true);
  assert.equal(logic.shouldCollapse({ measuredHeight: 22 * 8, lineHeight: 22 }), false);
  assert.equal(logic.shouldCollapse({ measuredHeight: 22 * 8 + 1, lineHeight: 22 }), true);
});

test('buildSharePath 带 slug 与 from=share（AC4）', () => {
  assert.equal(logic.buildSharePath('founder-ep-014', 'share'), '/pages/podcast/episode?slug=founder-ep-014&from=share');
  assert.equal(logic.buildSharePath('founder ep 014'), '/pages/podcast/episode?slug=founder%20ep%20014&from=share');
  // 默认来源必须是 share
  assert.ok(logic.buildSharePath('x').includes('from=share'));
});

test('resolveChapterIndex：按 start_sec 定位章节', () => {
  const chapters = [
    { start_sec: 0, title: 'a' },
    { start_sec: 180, title: 'b' },
    { start_sec: 420, title: 'c' },
    { start_sec: 660, title: 'd' },
  ];
  assert.equal(logic.resolveChapterIndex(chapters, 0), 0);
  assert.equal(logic.resolveChapterIndex(chapters, 179), 0);
  assert.equal(logic.resolveChapterIndex(chapters, 180), 1);
  assert.equal(logic.resolveChapterIndex(chapters, 500), 2); // 第 3 章
  assert.equal(logic.resolveChapterIndex(chapters, 661), 3);
  assert.equal(logic.resolveChapterIndex([], 10), -1);
});

test('formatTime：mm:ss 与 h:mm:ss', () => {
  assert.equal(logic.formatTime(0), '00:00');
  assert.equal(logic.formatTime(65), '01:05');
  assert.equal(logic.formatTime(420), '07:00');
  assert.equal(logic.formatTime(3725), '1:02:05');
  assert.equal(logic.formatTime(-5), '00:00');
});

test('progressPercent：夹在 0–100 之间', () => {
  assert.equal(logic.progressPercent(0, 100), 0);
  assert.equal(logic.progressPercent(50, 100), 50);
  assert.equal(logic.progressPercent(150, 100), 100);
  assert.equal(logic.progressPercent(10, 0), 0);
});

test('isOffline：空、404、offline 均判定为下线', () => {
  assert.equal(logic.isOffline(null), true);
  assert.equal(logic.isOffline(undefined), true);
  // 平台可能只回 status=404 或只回 offline=true，两种都要判成下线，故用不完整响应体做输入。
  assert.equal(logic.isOffline({ status: 404, slug: 'unknown' } as unknown as EpisodeResponse), true);
  assert.equal(logic.isOffline({ offline: true } as unknown as EpisodeResponse), true);
  assert.equal(logic.isOffline({ slug: 'x', title: 'y' } as unknown as EpisodeResponse), false);
});

test('sanitizeRichText：保留白名单标签结构，剥掉属性与未授权标签', () => {
  const nodes: RichTextNode[] = [
    { type: 'text', text: '正常文本' },
    {
      type: 'element',
      tagName: 'p',
      attrs: { style: 'color:red', onclick: 'steal()' },
      children: [{ type: 'text', text: '段落' }],
    },
    {
      type: 'element',
      tagName: 'img',
      attrs: { src: 'https://example.invalid/x.png', onerror: 'alert(1)' },
      children: [{ type: 'text', text: '未授权标签只留子节点' }],
    },
    '<b>粗体</b>标签',
  ];
  assert.deepEqual(logic.sanitizeRichText(nodes), [
    { type: 'text', text: '正常文本' },
    { type: 'element', tagName: 'p', children: [{ type: 'text', text: '段落' }] },
    { type: 'text', text: '未授权标签只留子节点' },
    { type: 'text', text: '粗体标签' },
  ]);
  assert.deepEqual(logic.sanitizeRichText(null), []);
  assert.deepEqual(logic.sanitizeRichText([]), []);
});

test('setPlatformHostAllowlist：白名单可运行时覆盖，非法值被清洗', () => {
  assert.deepEqual(logic.getPlatformHostAllowlist(), ['example.invalid']);
  logic.setPlatformHostAllowlist([' Xiaoyuzhou.example ', '', 'Apple.Example']);
  assert.deepEqual(logic.getPlatformHostAllowlist(), ['xiaoyuzhou.example', 'apple.example']);
  assert.equal(logic.isAllowedClipboardUrl('https://xiaoyuzhou.example/ep'), true);
  assert.equal(logic.isAllowedClipboardUrl('https://example.invalid/ep'), false);
  logic.setPlatformHostAllowlist(['example.invalid']);
  assert.equal(logic.isAllowedClipboardUrl('https://example.invalid/ep'), true);
});

test('isAllowedClipboardUrl：只接受 https 与白名单主机', () => {
  assert.equal(logic.isAllowedClipboardUrl('https://example.invalid/xiaoyuzhou/ep014'), true);
  assert.equal(logic.isAllowedClipboardUrl('https://EXAMPLE.invalid/x'), true);
  assert.equal(logic.isAllowedClipboardUrl('http://example.invalid/x'), false);
  assert.equal(logic.isAllowedClipboardUrl('https://evil.example.com/x'), false);
  assert.equal(logic.isAllowedClipboardUrl('https://example.invalid.evil.com/x'), false);
  assert.equal(logic.isAllowedClipboardUrl('javascript:alert(1)'), false);
  assert.equal(logic.isAllowedClipboardUrl(''), false);
});
