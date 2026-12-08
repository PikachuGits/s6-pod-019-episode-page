interface AppGlobalData {
  appName: string;
}

App<{ globalData: AppGlobalData }>({
  globalData: { appName: '会员空间小程序（mock）' },
  onLaunch() {
    // 本单不需要登录态或启动参数处理，保留空实现以对齐小程序 App 生命周期。
  },
});
