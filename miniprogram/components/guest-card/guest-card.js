"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
Component({
    properties: {
        // 占位组件：本单只负责传参与抛出事件，嘉宾主页由后续工单接入。
        guest: { type: Object, value: {} },
    },
    methods: {
        onTap() {
            this.triggerEvent('open', { guest: this.data.guest });
        },
    },
});
