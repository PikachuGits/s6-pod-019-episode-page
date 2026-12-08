import type { PlatformLink } from '../../types/models';

interface PlatformListData {
  platforms: PlatformLink[];
}

interface PlatformListProps {
  [key: string]: any;
  platforms: { type: ArrayConstructor; value: PlatformLink[] };
}

interface PlatformListMethods {
  [key: string]: (...args: any[]) => void;
  onTap(e: WechatMiniprogram.TouchEvent): void;
}

/**
 * 其他平台收听列表：整行可点，右侧挂「复制链接」标签，点击只上抛 url。
 * 小程序不能直接拉起外部 App，复制动作由页面统一处理。
 */
Component<PlatformListData, PlatformListProps, PlatformListMethods>({
  properties: {
    platforms: { type: Array, value: [] },
  },

  methods: {
    onTap(e) {
      const url = e.currentTarget.dataset.url as string;
      if (!url) return;
      this.triggerEvent('copy', { url });
    },
  },
});
