/**
 * 节目页纯逻辑：不依赖 wx 运行时，可直接被 Node 单测覆盖。
 * 约定：章节 start_sec 为秒（整数），页面高亮与播放都以秒为单位比较。
 */
import type { Chapter, EpisodeResponse, OfflineResponse, RichTextNode } from '../types/models';

export const INTRO_COLLAPSE_LINES = 8;

/** 节目介绍只接受纯文本节点，真实接口若返回 HTML 节点也在此收口。 */
const SCRIPT_OR_TAG = /<[^>]*>/g;

/** 其他平台链接的主机白名单（mock 用 example.invalid；接入真实平台时按后台配置替换）。 */
export const PLATFORM_HOST_ALLOWLIST: string[] = ['example.invalid'];

export interface CollapseOptions {
  /** 真实渲染高度（px）。 */
  measuredHeight?: number;
  /** 单行高度（px），与 wxss 中 .intro-body 的 line-height 保持一致。 */
  lineHeight?: number;
  /** 测量失败时的行数估算值。 */
  lines?: number;
}

/** rich-text nodes -> 纯文本，便于估算行数与无障碍朗读。 */
export function nodesToText(nodes?: RichTextNode[] | null): string {
  if (!Array.isArray(nodes)) return '';
  return nodes
    .map((node) => {
      if (node == null) return '';
      if (typeof node === 'string') return node;
      if (node.type === 'text') return node.text || '';
      if (Array.isArray(node.children)) return nodesToText(node.children);
      return '';
    })
    .join('');
}

/**
 * rich-text 入参消毒：只保留 text 节点（含字符串简写），剥掉标签与全部属性，
 * 未知节点与其属性一律丢弃，避免接口数据里混入标签造成注入。
 */
export function sanitizeRichText(nodes?: RichTextNode[] | null): RichTextNode[] {
  const out: RichTextNode[] = [];
  const walk = (list: RichTextNode[]): void => {
    for (const node of list) {
      if (node == null) continue;
      if (typeof node === 'string') {
        out.push({ type: 'text', text: node.replace(SCRIPT_OR_TAG, '') });
        continue;
      }
      if (node.type === 'text' && typeof node.text === 'string') {
        out.push({ type: 'text', text: node.text.replace(SCRIPT_OR_TAG, '') });
        continue;
      }
      if (Array.isArray(node.children)) walk(node.children);
    }
  };
  if (Array.isArray(nodes)) walk(nodes);
  return out;
}

/** 估算文本行数：CJK 按 1 个字符宽，ASCII 按 0.55 个字符宽。 */
export function estimateLines(text: string, charsPerLine?: number): number {
  const width = Number(charsPerLine) > 0 ? Number(charsPerLine) : 18;
  let used = 0;
  let lines = 0;
  for (const ch of String(text || '')) {
    if (ch === '\n') {
      lines += 1;
      used = 0;
      continue;
    }
    used += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.55;
    if (used >= width) {
      lines += 1;
      used = 0;
    }
  }
  if (used > 0 || lines === 0) lines += 1;
  return lines;
}

/**
 * 是否折叠。measuredHeight 优先（真实渲染高度），否则用行数估算。
 * 8 行及以内不折叠，超过 8 行折叠并展示「展开」。
 */
export function shouldCollapse(options: CollapseOptions = {}): boolean {
  const { measuredHeight, lineHeight, lines } = options;
  if (Number(measuredHeight) > 0 && Number(lineHeight) > 0) {
    return Number(measuredHeight) > Number(lineHeight) * INTRO_COLLAPSE_LINES;
  }
  return Number(lines || 0) > INTRO_COLLAPSE_LINES;
}

/** 分享路径：必须带 slug 与 from=share。 */
export function buildSharePath(slug: string, from?: string): string {
  const safeSlug = encodeURIComponent(String(slug || '').trim());
  const source = from || 'share';
  return `/pages/podcast/episode?slug=${safeSlug}&from=${source}`;
}

/** 当前时间点落在哪一章；返回 -1 表示在第一章开始之前。 */
export function resolveChapterIndex(chapters: Chapter[] | undefined, currentTime: number): number {
  if (!Array.isArray(chapters) || chapters.length === 0) return -1;
  const now = Number(currentTime) || 0;
  let index = -1;
  for (let i = 0; i < chapters.length; i += 1) {
    if (now >= Number(chapters[i].start_sec || 0)) index = i;
    else break;
  }
  return index;
}

/** 播放进度条比例，0–100 的整数，避免出现 NaN 或 >100。 */
export function progressPercent(currentTime: number, durationSec: number): number {
  const total = Number(durationSec) || 0;
  if (total <= 0) return 0;
  const ratio = (Number(currentTime) || 0) / total;
  return Math.max(0, Math.min(100, Math.round(ratio * 100)));
}

/** 秒 -> mm:ss（超过 1 小时用 h:mm:ss）。 */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/**
 * 复制链接前的校验：必须是 https，且主机在白名单内。
 * 小程序不能拉起外部 App，这里只写剪贴板；白名单防止把任意链接塞进剪贴板。
 */
export function isAllowedClipboardUrl(url: string, allowedHosts: string[] = PLATFORM_HOST_ALLOWLIST): boolean {
  const value = String(url || '').trim();
  const matched = /^https:\/\/([^/?#]+)/i.exec(value);
  if (!matched) return false;
  const host = matched[1].toLowerCase().split(':')[0];
  return allowedHosts.some((item) => item.toLowerCase() === host);
}

/** 404 判定：接口返回空或 status=404 视为已下线（返回 true 时收窄为下线结构）。 */
export function isOffline(payload?: EpisodeResponse | null): payload is OfflineResponse {
  if (!payload) return true;
  // 平台可能只回 status=404、只回 offline=true，或者直接回空对象，三种都算下线。
  const candidate = payload as { status?: number; offline?: boolean; slug?: string };
  return candidate.status === 404 || candidate.offline === true || !candidate.slug;
}
