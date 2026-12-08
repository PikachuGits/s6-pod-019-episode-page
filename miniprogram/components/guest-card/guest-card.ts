import type { Guest } from '../../types/models';

interface GuestCardData {
  guest: Guest;
}

interface GuestCardProps {
  // 微信 PropertyOption 要求属性表带索引签名。
  [key: string]: any;
  guest: { type: ObjectConstructor; value: Record<string, unknown> };
}

interface GuestCardMethods {
  // 微信 Component 的 MethodOption 要求方法集合带索引签名。
  [key: string]: (...args: any[]) => void;
  onTap(): void;
}

Component<GuestCardData, GuestCardProps, GuestCardMethods>({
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
