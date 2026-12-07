/** 节目详情接口的数据契约（与 services/api.js 的 mock 返回一致）。 */

export type PlayType = 'self_hosted' | 'external_embed';

export interface Chapter {
  start_sec: number;
  title: string;
  /** 页面渲染时补上的 mm:ss，接口可不返回 */
  start_text?: string;
}

export interface RichTextNode {
  type: 'text' | 'node';
  text?: string;
  children?: RichTextNode[];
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
  play: { type: PlayType; url: string };
  intro_nodes: RichTextNode[];
  chapters: Chapter[];
  guest: { name: string; title: string; org: string; avatar: string };
  referral: { cta: string; target: string };
  related: Array<{ slug: string; title: string; cover_url: string }>;
  other_platforms: Array<{ name: string; url: string }>;
}
