"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
Page({
    data: { episodes: [], offlineDemoSlug: 'founder-ep-099' },
    onLoad() {
        this.setData({ episodes: (0, api_1.listEpisodes)() });
    },
    openEpisode(e) {
        const slug = e.currentTarget.dataset.slug;
        wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(slug)}` });
    },
    openOfflineDemo() {
        wx.navigateTo({ url: `/pages/podcast/episode?slug=${encodeURIComponent(this.data.offlineDemoSlug)}` });
    },
});
