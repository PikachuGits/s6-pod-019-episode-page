const api = require('../../services/api');

Page({
  data: { episodes: [], offlineDemoSlug: 'founder-ep-099' },
  onLoad() {
    this.setData({ episodes: api.listEpisodes() });
  },
  openEpisode(e) {
    const slug = e.currentTarget.dataset.slug;
    wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(slug)}` });
  },
  openOfflineDemo() {
    wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(this.data.offlineDemoSlug)}` });
  },
});
