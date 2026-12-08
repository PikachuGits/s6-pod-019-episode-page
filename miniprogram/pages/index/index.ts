import { listEpisodes } from '../../services/api';
import type { EpisodeSummary } from '../../types/models';

interface IndexPageData {
  episodes: EpisodeSummary[];
  offlineDemoSlug: string;
}

interface IndexPageMethods {
  openEpisode(e: WechatMiniprogram.TouchEvent): void;
  openOfflineDemo(): void;
}

Page<IndexPageData, IndexPageMethods>({
  data: { episodes: [], offlineDemoSlug: 'founder-ep-099' },

  onLoad() {
    this.setData({ episodes: listEpisodes() });
  },

  openEpisode(e) {
    const slug = e.currentTarget.dataset.slug as string;
    wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(slug)}` });
  },

  openOfflineDemo() {
    wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(this.data.offlineDemoSlug)}` });
  },
});
