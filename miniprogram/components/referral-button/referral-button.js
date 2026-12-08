"use strict";
Component({
    properties: {
        cta: { type: String, value: '请平台引荐' },
    },
    methods: {
        onTap() {
            this.triggerEvent('referral', { cta: this.data.cta });
        },
    },
});
