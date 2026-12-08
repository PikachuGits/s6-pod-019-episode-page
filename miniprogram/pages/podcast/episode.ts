import { fetchEpisode } from '../../services/api';
import * as player from '../../utils/player';
import * as logic from '../../utils/episode-logic';
import type { Episode } from '../../types/models';

const LINE_HEIGHT_PX = 22; // 与 wxss 中 .intro-body 的 line-height 保持一致（44rpx ≈ 22px @375）
const CHARS_PER_LINE = 18; // 375px 宽、28rpx 字号下的估算值，仅作测量失败时的兜底

interface EpisodePageData {
  loading: boolean;
  offline: boolean;
  slug: string;
  from: string;
  episode: Episode | null;
  introCollapsed: boolean;
  introExpandable: boolean;
  activeChapterIndex: number;
  isCurrentEpisode: boolean;
  playing: boolean;
  currentTimeSeconds: number;
  currentTimeText: string;
  durationText: string;
  progress: number;
  disclosureVisible: boolean;
}

interface RelatedTapEvent {
  detail?: { slug?: string };
  currentTarget?: { dataset?: Record<string, unknown> };
}

interface EpisodePageMethods {
  load(slug: string): Promise<void>;
  measureIntro(estimatedLines: number): void;
  unbindPlayer(): void;
  syncPlayer(state: player.PlayerState): void;
  onToggleIntro(): void;
  onMainPlay(): void;
  onChapterSelect(e: WechatMiniprogram.CustomEvent<{ index: number }>): void;
  onCopyPlatform(e: WechatMiniprogram.CustomEvent<{ url: string }>): void;
  onReferral(): void;
  onRelatedTap(e: RelatedTapEvent): void;
  onBackHome(): void;
  /** 播放器订阅句柄，仅页面实例内部使用。 */
  _unsubscribe?: (() => void) | null;
  /** 上一次渲染的状态键（slug + 整秒 + 播放态），用于把 250ms tick 节流到每秒一次。 */
  _lastRenderKey?: string;
}

Page<EpisodePageData, EpisodePageMethods>({
  data: {
    loading: true,
    offline: false,
    slug: '',
    from: '',
    episode: null,
    introCollapsed: false,
    introExpandable: false,
    activeChapterIndex: -1,
    isCurrentEpisode: false,
    playing: false,
    currentTimeSeconds: 0,
    currentTimeText: '00:00',
    durationText: '00:00',
    progress: 0,
    disclosureVisible: false,
  },

  onLoad(options) {
    const slug = (options && options.slug) || '';
    const from = (options && options.from) || '';
    this.setData({ slug, from });
    this._lastRenderKey = '';
    this.load(slug);
  },

  onShow() {
    if (!this._unsubscribe) {
      this._unsubscribe = player.subscribe((state) => this.syncPlayer(state));
    }
  },

  onHide() {
    // 页面隐藏时保留播放（全局播放器语义），只解绑视图订阅，避免后台空转 setData。
    this.unbindPlayer();
  },

  onUnload() {
    this.unbindPlayer();
  },

  unbindPlayer() {
    if (this._unsubscribe) {
      this._unsubscribe();
      this._unsubscribe = null;
    }
  },

  async load(slug) {
    this.setData({ loading: true, offline: false });
    const payload = await fetchEpisode(slug);
    if (logic.isOffline(payload)) {
      this.setData({ loading: false, offline: true, episode: null });
      return;
    }
    const episode: Episode = payload;
    // 接口节点先消毒再进 rich-text，避免真实接口回传标签/属性造成注入。
    episode.intro_nodes = logic.sanitizeRichText(episode.intro_nodes);
    const text = logic.nodesToText(episode.intro_nodes);
    const lines = logic.estimateLines(text, CHARS_PER_LINE);
    episode.chapters = (episode.chapters || []).map((chapter) => ({
      ...chapter,
      start_text: logic.formatTime(chapter.start_sec),
    }));
    this.setData(
      {
        loading: false,
        offline: false,
        episode,
        disclosureVisible: !!(episode.is_sponsored && episode.sponsor_disclosure),
        introCollapsed: false,
        introExpandable: logic.shouldCollapse({ lines }),
        durationText: logic.formatTime(episode.duration_sec),
      },
      () => this.measureIntro(lines),
    );
  },

  /** 真实渲染高度优先；测量拿不到高度时退回行数估算。 */
  measureIntro(estimatedLines) {
    const query = this.createSelectorQuery();
    query.select('#intro-body').boundingClientRect((rect) => {
      const measured = rect && rect.height;
      const collapse = logic.shouldCollapse({
        measuredHeight: measured,
        lineHeight: LINE_HEIGHT_PX,
        lines: estimatedLines,
      });
      this.setData({ introExpandable: collapse, introCollapsed: collapse });
    });
    query.exec();
  },

  onToggleIntro() {
    if (!this.data.introExpandable) return;
    this.setData({ introCollapsed: !this.data.introCollapsed });
  },

  onMainPlay() {
    const episode = this.data.episode;
    if (!episode) return;
    if (episode.play && episode.play.type === 'external_embed') {
      if (!logic.isAllowedClipboardUrl(episode.play.url)) {
        wx.showToast({ title: '链接不可用', icon: 'none' });
        return;
      }
      wx.setClipboardData({
        data: episode.play.url,
        success: () => wx.showToast({ title: '链接已复制，请在浏览器打开', icon: 'none' }),
      });
      return;
    }
    const startAt = this.data.isCurrentEpisode ? this.data.currentTimeSeconds : 0;
    player.toggle(episode, startAt);
  },

  onChapterSelect(e) {
    const index = Number(e.detail.index);
    const episode = this.data.episode;
    if (!episode || !episode.chapters || !episode.chapters[index]) return;
    const chapter = episode.chapters[index];
    const startSec = Number(chapter.start_sec) || 0;
    const state = player.snapshot();
    if (state.slug === episode.slug) {
      player.seek(startSec);
      if (!state.playing) player.play(episode, startSec);
    } else {
      player.play(episode, startSec);
    }
    this.setData({ activeChapterIndex: index });
  },

  onCopyPlatform(e) {
    const url = e.detail && e.detail.url;
    if (!url) return;
    // 只复制 https 且主机在白名单内的平台链接，其他一律不落剪贴板。
    if (!logic.isAllowedClipboardUrl(url)) {
      wx.showToast({ title: '链接不可用', icon: 'none' });
      return;
    }
    wx.setClipboardData({
      data: url,
      success: () => wx.showToast({ title: '链接已复制', icon: 'none' }),
    });
  },

  onReferral() {
    wx.showToast({ title: '引荐申请已提交（占位）', icon: 'none' });
  },

  onRelatedTap(e) {
    const slug = (e.detail && e.detail.slug) || (e.currentTarget && (e.currentTarget.dataset || {}).slug);
    if (!slug) return;
    wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(String(slug))}` });
  },

  onBackHome() {
    wx.reLaunch({ url: '/pages/index/index' });
  },

  /** 每秒最多刷新一次视图，避免 250ms tick 造成无谓渲染。 */
  syncPlayer(state) {
    const episode = this.data.episode;
    const isCurrent = !!episode && state.slug === episode.slug;
    // 节流键必须含播放态：seek 与暂停常落在同一秒内，只比秒数会把暂停态吞掉。
    const key = `${state.slug}|${Math.floor(state.currentTime)}|${state.playing}`;
    if (isCurrent && key === this._lastRenderKey) return;
    this._lastRenderKey = key;
    this.setData({
      isCurrentEpisode: isCurrent,
      playing: isCurrent && state.playing,
      currentTimeSeconds: isCurrent ? state.currentTime : 0,
      currentTimeText: logic.formatTime(isCurrent ? state.currentTime : 0),
      progress: isCurrent ? logic.progressPercent(state.currentTime, state.duration) : 0,
      activeChapterIndex: isCurrent && episode ? logic.resolveChapterIndex(episode.chapters, state.currentTime) : -1,
    });
  },

  onShareAppMessage() {
    const episode = this.data.episode;
    return {
      title: episode ? episode.title : '创始人播客',
      path: logic.buildSharePath(this.data.slug, 'share'),
      imageUrl: episode ? episode.cover_url : '',
    };
  },

  onShareTimeline() {
    return {
      title: this.data.episode ? this.data.episode.title : '创始人播客',
      query: `slug=${encodeURIComponent(this.data.slug)}&from=timeline`,
    };
  },
});
