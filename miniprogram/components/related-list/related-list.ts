import type { RelatedItem } from '../../types/models';

interface RelatedListData {
  items: RelatedItem[];
}

interface RelatedListProps {
  // 微信 PropertyOption 要求属性表带索引签名。
  [key: string]: any;
  items: { type: ArrayConstructor; value: RelatedItem[] };
}

interface RelatedListMethods {
  // 微信 Component 的 MethodOption 要求方法集合带索引签名。
  [key: string]: (...args: any[]) => void;
  onTap(e: WechatMiniprogram.TouchEvent): void;
}

Component<RelatedListData, RelatedListProps, RelatedListMethods>({
  properties: {
    items: { type: Array, value: [] },
  },

  methods: {
    onTap(e) {
      const slug = e.currentTarget.dataset.slug as string;
      this.triggerEvent('open', { slug });
    },
  },
});
