"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const episode_logic_1 = require("./utils/episode-logic");
App({
    globalData: { appName: '会员空间小程序（mock）' },
    onLaunch() {
        // 平台链接白名单来自运行时配置（运营/后台下发后写入本地缓存），不在代码里写死业务域名。
        // 接入真实后台时：登录/启动后 GET /api/mini/config，把 platform_hosts 写入该缓存键即可。
        const configured = wx.getStorageSync('platform_hosts');
        if (Array.isArray(configured) && configured.length > 0) {
            (0, episode_logic_1.setPlatformHostAllowlist)(configured);
        }
    },
});
