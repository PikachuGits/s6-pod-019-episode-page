"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * 章节列表：时间点在左、标题在右，播放中把标题染色并在右侧挂「正在播放」标签。
 * 只负责展示与上抛点击，跳转/seek 由页面决定（同集 seek、异集起播）。
 */
Component({
    properties: {
        chapters: { type: Array, value: [] },
        activeIndex: { type: Number, value: -1 },
    },
    methods: {
        onTap(e) {
            const index = Number(e.currentTarget.dataset.index);
            if (Number.isNaN(index))
                return;
            this.triggerEvent('select', { index });
        },
    },
});
