/**
 * 节目页与 mock 接口共用的数据模型。
 * 字段与 GET /api/mini/podcast/episodes/{slug} 的返回体一一对应，
 * 真实接口接入时保持同结构即可，页面与组件不需要改动。
 */

/** rich-text 节点：允许纯字符串（微信 rich-text 也接受字符串节点）。 */
export type RichTextNode = string | RichTextNodeObject;

export interface RichTextNodeObject {
  type?: string;
  text?: string;
  children?: RichTextNode[];
  [key: string]: unknown;
}

/** self_hosted：站内音频；external_embed：外部托管，只能复制链接。 */
export type PlayType = 'self_hosted' | 'external_embed';

export interface PlayInfo {
  type: PlayType;
  url: string;
}

export interface Chapter {
  start_sec: number;
  title: string;
  /** 由页面用 formatTime 补齐，仅用于渲染，接口可不返回。 */
  start_text?: string;
}

export interface Guest {
  name: string;
  title: string;
  org: string;
  avatar?: string;
}

export interface Referral {
  cta: string;
  target: string;
}

export interface RelatedItem {
  slug: string;
  title: string;
  cover_url: string;
}

export interface PlatformLink {
  name: string;
  url: string;
}

export interface Episode {
  slug: string;
  title: string;
  column: string;
  published_at: string;
  duration_sec: number;
  is_sponsored: boolean;
  sponsor_disclosure: string;
  cover_url: string;
  play: PlayInfo;
  intro_nodes: RichTextNode[];
  chapters: Chapter[];
  guest: Guest;
  referral: Referral;
  related: RelatedItem[];
  other_platforms: PlatformLink[];
}

/** 未知 slug / 已下架时的返回体（真实接口为 HTTP 404 或该结构）。 */
export interface OfflineResponse {
  status: 404;
  slug: string;
  offline: true;
}

export type EpisodeResponse = Episode | OfflineResponse;

/** 播放器只依赖这四个字段，便于单测用最小 fixture。 */
export type PlayableEpisode = Pick<Episode, 'slug' | 'title' | 'duration_sec' | 'play'>;

/** 首页列表项，只包含跳转所需字段。 */
export interface EpisodeSummary {
  slug: string;
  title: string;
  cover_url: string;
}
